/**
 * Rqeeb Voice realtime client for the Live Monitor (Phase 2 contract, 2026-10-18).
 *
 * Transport: Pusher private channels, authorised by the backend through
 * `POST /api/customer/broadcasting/auth` (form-encoded `socket_id` + `channel_name`,
 * Sanctum bearer in the Authorization header — the token never goes into a URL).
 *
 *   private-voice.tenant.{tenant_id}  → voice.call.started, voice.call.transcript,
 *                                       voice.call.agent_state, voice.call.handoff_requested
 *   private-client.{client_id}        → voice.call.ended (authoritative, after metering)
 *
 * Pusher is not a durable queue: the view refreshes calls/usage and the `live` snapshots
 * whenever the connection comes back (`onStatusChange("connected")` after a drop).
 */

import type Pusher from "pusher-js";
import type { Channel } from "pusher-js";
import { endpoints } from "@/lib/endpoints";
import { getAuthToken } from "@/lib/api";
import type {
  LiveCallAgentStateEvent,
  LiveCallEndedEvent,
  LiveCallHandoffEvent,
  LiveCallStartedEvent,
  LiveCallTranscriptEvent,
  VoiceAgentState,
} from "@/types/voice";

export type VoiceSocketStatus = "connecting" | "connected" | "reconnecting" | "offline";

export type VoiceSocketEventType =
  | "voice.call.started"
  | "voice.call.transcript"
  | "voice.call.ended"
  | "voice.call.handoff_requested"
  | "voice.call.agent_state";

export interface VoiceSocketCallbacks {
  onCallStarted?: (event: LiveCallStartedEvent) => void;
  onTranscript?: (event: LiveCallTranscriptEvent) => void;
  onCallEnded?: (event: LiveCallEndedEvent) => void;
  onHandoffRequested?: (event: LiveCallHandoffEvent) => void;
  onAgentState?: (event: LiveCallAgentStateEvent) => void;
  onStatusChange?: (status: VoiceSocketStatus) => void;
  /** The backend refused the private-channel subscription (403 = missing `voice.read`). */
  onAuthError?: (channel: string, status: number | null) => void;
}

export interface VoiceSocketOptions {
  tenantId: string;
  /** Numeric client id of the signed-in user; owner of `private-client.{client_id}`. */
  clientId?: string | number | null;
  callbacks?: VoiceSocketCallbacks;
}

export const VOICE_TENANT_CHANNEL = (tenantId: string) => `private-voice.tenant.${tenantId}`;
export const CLIENT_CHANNEL = (clientId: string | number) => `private-client.${clientId}`;

const PUSHER_STATE_TO_STATUS: Record<string, VoiceSocketStatus> = {
  initialized: "connecting",
  connecting: "connecting",
  connected: "connected",
  unavailable: "reconnecting",
  failed: "offline",
  disconnected: "offline",
};

interface PusherSubscriptionError {
  status?: number;
  error?: string;
  type?: string;
}

/** Reads Pusher public config from the environment (empty → realtime off, polling only). */
export function pusherConfig(): { key: string; cluster: string } | null {
  const key = (process.env.NEXT_PUBLIC_PUSHER_KEY ?? "").trim();
  const cluster = (process.env.NEXT_PUBLIC_PUSHER_CLUSTER ?? "").trim();
  if (!key || !cluster) return null;
  return { key, cluster };
}

type PusherCtor = typeof Pusher;

let pusherCtorPromise: Promise<PusherCtor> | null = null;
function loadPusher(): Promise<PusherCtor> {
  if (!pusherCtorPromise) {
    pusherCtorPromise = import("pusher-js").then((m) => (m.default ?? m) as PusherCtor);
  }
  return pusherCtorPromise;
}

/** Bearer + Accept for the channel-authorisation request, read fresh on every call. */
export function authHeaders(): Record<string, string> {
  const token = getAuthToken();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    Accept: "application/json",
  };
}

/** Test seam: inject a Pusher constructor instead of the dynamic import. */
export function __setPusherCtorForTests(ctor: PusherCtor | null) {
  pusherCtorPromise = ctor ? Promise.resolve(ctor) : null;
}

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
}

function s(v: unknown): string | undefined {
  return typeof v === "string" ? v : typeof v === "number" ? String(v) : undefined;
}

export class VoiceSocketClient {
  private readonly tenantId: string;
  private readonly clientId: string | number | null;
  private readonly callbacks: VoiceSocketCallbacks;
  private pusher: Pusher | null = null;
  private tenantChannel: Channel | null = null;
  private clientChannel: Channel | null = null;
  private destroyed = false;
  private wasConnected = false;
  private lastStatus: VoiceSocketStatus | null = null;

  constructor(tenantId: string, callbacks?: VoiceSocketCallbacks);
  constructor(options: VoiceSocketOptions);
  constructor(arg: string | VoiceSocketOptions, callbacks: VoiceSocketCallbacks = {}) {
    if (typeof arg === "string") {
      this.tenantId = arg;
      this.clientId = null;
      this.callbacks = callbacks;
    } else {
      this.tenantId = arg.tenantId;
      this.clientId = arg.clientId ?? null;
      this.callbacks = arg.callbacks ?? {};
    }
  }

  public connect(): void {
    if (this.destroyed || this.pusher) return;
    const cfg = pusherConfig();
    const token = getAuthToken();
    if (!cfg || !token) {
      // Realtime not configured or not signed in: the view falls back to polling.
      this.setStatus("offline");
      return;
    }
    this.setStatus("connecting");

    loadPusher()
      .then((PusherCtor) => {
        if (this.destroyed) return;
        // Pusher re-authorises every private channel on each reconnect: the bearer is read
        // per request (`headersProvider`) so a rotated Sanctum token keeps working. The
        // default ajax transport posts form-encoded `socket_id` + `channel_name`, and a 403
        // still arrives as `pusher:subscription_error` with its HTTP status.
        const pusher = new PusherCtor(cfg.key, {
          cluster: cfg.cluster,
          forceTLS: true,
          channelAuthorization: {
            transport: "ajax",
            endpoint: `/api${endpoints.broadcasting.auth}`,
            headersProvider: () => authHeaders(),
          },
        });
        this.pusher = pusher;

        pusher.connection.bind("state_change", (states: { previous: string; current: string }) => {
          if (this.destroyed) return;
          const mapped = PUSHER_STATE_TO_STATUS[states.current] ?? "reconnecting";
          if (mapped === "connected") {
            this.setStatus("connected");
            this.wasConnected = true;
          } else if (mapped === "connecting" && this.wasConnected) {
            this.setStatus("reconnecting");
          } else {
            this.setStatus(mapped);
          }
        });

        this.tenantChannel = pusher.subscribe(VOICE_TENANT_CHANNEL(this.tenantId));
        this.bindTenantEvents(this.tenantChannel);

        if (this.clientId !== null && this.clientId !== undefined && this.clientId !== "") {
          this.clientChannel = pusher.subscribe(CLIENT_CHANNEL(this.clientId));
          this.bindClientEvents(this.clientChannel);
        }
      })
      .catch(() => {
        if (!this.destroyed) this.setStatus("offline");
      });
  }

  private bindTenantEvents(channel: Channel) {
    channel.bind("pusher:subscription_error", (err: PusherSubscriptionError) => {
      this.callbacks.onAuthError?.(
        channel.name,
        typeof err?.status === "number" ? err.status : null,
      );
    });
    channel.bind("voice.call.started", (data: unknown) => {
      const d = asRecord(data);
      const callId = s(d.call_id);
      if (!callId) return;
      this.callbacks.onCallStarted?.({
        call_id: callId,
        agent_id: s(d.agent_id) ?? "",
        agent_name: s(d.agent_name),
        started_at: s(d.started_at) ?? new Date().toISOString(),
        source: (s(d.source) ?? "widget") as LiveCallStartedEvent["source"],
      });
    });
    channel.bind("voice.call.transcript", (data: unknown) => {
      const d = asRecord(data);
      const callId = s(d.call_id);
      const turn = asRecord(d.turn);
      if (!callId || typeof turn.text !== "string") return;
      const role = s(turn.role);
      this.callbacks.onTranscript?.({
        call_id: callId,
        turn: {
          t: typeof turn.t === "number" ? turn.t : Number(turn.t) || 0,
          role: (role === "agent" || role === "supervisor" ? role : "user") as
            "user" | "agent" | "supervisor",
          text: turn.text,
        },
      });
    });
    channel.bind("voice.call.agent_state", (data: unknown) => {
      const d = asRecord(data);
      const callId = s(d.call_id);
      const state = s(d.state) ?? s(d.agent_state);
      if (!callId || (state !== "listening" && state !== "thinking" && state !== "speaking")) {
        return;
      }
      this.callbacks.onAgentState?.({ call_id: callId, agent_state: state as VoiceAgentState });
    });
    channel.bind("voice.call.handoff_requested", (data: unknown) => {
      const d = asRecord(data);
      const callId = s(d.call_id);
      if (!callId) return;
      this.callbacks.onHandoffRequested?.({ call_id: callId, reason: s(d.reason) });
    });
  }

  private bindClientEvents(channel: Channel) {
    channel.bind("pusher:subscription_error", (err: PusherSubscriptionError) => {
      this.callbacks.onAuthError?.(
        channel.name,
        typeof err?.status === "number" ? err.status : null,
      );
    });
    channel.bind("voice.call.ended", (data: unknown) => {
      const d = asRecord(data);
      const callId = s(d.call_id);
      if (!callId) return;
      // Events of another tenant on the shared client channel are ignored.
      if (s(d.tenant_id) && s(d.tenant_id) !== this.tenantId) return;
      this.callbacks.onCallEnded?.({
        call_id: callId,
        outcome: (s(d.outcome) ?? "answered") as LiveCallEndedEvent["outcome"],
        seconds: typeof d.seconds === "number" ? d.seconds : Number(d.seconds) || 0,
        billable_minutes: typeof d.billable_minutes === "number" ? d.billable_minutes : undefined,
        minutes_left: typeof d.minutes_left === "number" ? d.minutes_left : undefined,
      });
    });
  }

  private setStatus(status: VoiceSocketStatus) {
    if (this.lastStatus === status) return;
    this.lastStatus = status;
    this.callbacks.onStatusChange?.(status);
  }

  /** Unsubscribes both channels and closes the connection. Safe to call twice. */
  public disconnect(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    try {
      if (this.pusher) {
        if (this.tenantChannel) {
          this.tenantChannel.unbind_all();
          this.pusher.unsubscribe(this.tenantChannel.name);
        }
        if (this.clientChannel) {
          this.clientChannel.unbind_all();
          this.pusher.unsubscribe(this.clientChannel.name);
        }
        this.pusher.connection.unbind_all();
        this.pusher.disconnect();
      }
    } finally {
      this.pusher = null;
      this.tenantChannel = null;
      this.clientChannel = null;
      this.lastStatus = null;
      this.callbacks.onStatusChange?.("offline");
    }
  }

  /** Alias kept for callers that used the old API name. */
  public destroy(): void {
    this.disconnect();
  }
}
