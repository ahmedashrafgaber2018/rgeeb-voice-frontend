/**
 * Caller-side LiveKit client for the Shop Advisor hosted page (`/voice/{slug}`).
 *
 * Joins the room with the token from `POST /public/voice/shop-advisor/grant/redeem`, publishes the
 * microphone, plays the assistant's audio, streams product cards on topic `rqeeb.shop`, and listens
 * for call state & captions on topic `rqeeb.events`.
 *
 * The token is never logged or stored.
 */
import type { Participant, RemoteTrack, Room as LiveKitRoom } from "livekit-client";
import type {
  AssistantLiveState,
  LiveCallEndingEvent,
  LiveCaptionTurn,
  ShopStreamMessage,
} from "@/types/shopAdvisor";

export type ShopCallState = "idle" | "connecting" | "connected" | "reconnecting" | "ended";
export type ShopCallErrorCode =
  "mic_denied" | "connect_failed" | "token_expired" | "assistant_timeout";

export class ShopCallError extends Error {
  readonly code: ShopCallErrorCode;
  constructor(code: ShopCallErrorCode, message?: string) {
    super(message ?? code);
    this.name = "ShopCallError";
    this.code = code;
  }
}

export interface ShopCallClientOptions {
  url: string;
  token: string;
  onState?: (state: ShopCallState) => void;
  /** True while the assistant (any remote participant) is speaking. */
  onAgentSpeaking?: (speaking: boolean) => void;
  /** Local microphone level 0–100 (rough, from LiveKit's audio level). */
  onMicLevel?: (level: number) => void;
  /** The browser blocked autoplay of the assistant audio — call `startAudio()` from a click. */
  onAudioBlocked?: (blocked: boolean) => void;
  /** Fired when 30 seconds pass without an assistant participant joining. */
  onAssistantTimeout?: () => void;
  /** Assistant live state from `rqeeb.events` ('listening' | 'thinking' | 'speaking' | etc.). */
  onAssistantState?: (state: AssistantLiveState) => void;
  /** Captions from `rqeeb.events` turn message. */
  onCaptionTurn?: (turn: LiveCaptionTurn) => void;
  /** Call ending event from `rqeeb.events`. */
  onCallEnding?: (ending: LiveCallEndingEvent) => void;
  /** Product cards from text stream topic `rqeeb.shop`. */
  onShopMessage?: (msg: ShopStreamMessage) => void;
  onEnded?: () => void;
}

type AnyHandler = (...args: never[]) => void;

function isMicDenied(err: unknown): boolean {
  const e = err as { name?: string; message?: string };
  return (
    e?.name === "NotAllowedError" ||
    e?.name === "PermissionDeniedError" ||
    e?.name === "NotFoundError" ||
    /permission|denied|not allowed/i.test(e?.message ?? "")
  );
}

export class ShopCallClient {
  private readonly options: ShopCallClientOptions;
  private room: LiveKitRoom | null = null;
  private lk: typeof import("livekit-client") | null = null;
  private state: ShopCallState = "idle";
  private muted = false;
  private audioEls: HTMLMediaElement[] = [];
  private handlers: Array<[string, AnyHandler]> = [];
  private levelTimer: ReturnType<typeof setInterval> | null = null;
  private assistantTimer: ReturnType<typeof setTimeout> | null = null;
  private assistantJoined = false;
  private lastShopSeq = -1;

  constructor(options: ShopCallClientOptions) {
    this.options = options;
  }

  getState(): ShopCallState {
    return this.state;
  }

  isMuted(): boolean {
    return this.muted;
  }

  /** Connect, then publish the microphone. Rejects with `ShopCallError`. */
  async connect(): Promise<void> {
    if (this.room) return;
    this.setState("connecting");
    let lk: typeof import("livekit-client");
    try {
      lk = this.lk ?? (await import("livekit-client"));
      this.lk = lk;
    } catch {
      this.setState("ended");
      throw new ShopCallError("connect_failed", "livekit-client unavailable");
    }

    const room = new lk.Room({ adaptiveStream: true, dynacast: true });
    this.bind(room, lk);

    // Register text stream handler for product cards BEFORE connect (section 8).
    this.registerShopStreamHandler(room);

    try {
      await room.connect(this.options.url, this.options.token);
    } catch (err) {
      this.unbind(room);
      this.setState("ended");
      const msg = (err as Error)?.message ?? "";
      const expired = /401|403|expired|unauthori[sz]ed|invalid token/i.test(msg);
      throw new ShopCallError(expired ? "token_expired" : "connect_failed", msg);
    }
    this.room = room;

    // Check if assistant is already present among participants.
    for (const p of room.remoteParticipants.values()) {
      if (this.isAgent(p, lk)) {
        this.markAssistantJoined();
        break;
      }
    }

    // Start 30-second assistant timeout if not yet joined.
    if (!this.assistantJoined) {
      this.assistantTimer = setTimeout(() => {
        if (!this.assistantJoined && this.room) {
          this.hangUp();
          this.options.onAssistantTimeout?.();
        }
      }, 30000);
    }

    try {
      await room.localParticipant.setMicrophoneEnabled(true, {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      });
    } catch (err) {
      this.hangUp();
      throw new ShopCallError(
        isMicDenied(err) ? "mic_denied" : "connect_failed",
        (err as Error)?.message,
      );
    }

    this.setState("connected");
    this.startLevelMeter();
    if (!room.canPlaybackAudio) this.options.onAudioBlocked?.(true);
  }

  async setMuted(muted: boolean): Promise<void> {
    if (!this.room) return;
    try {
      await this.room.localParticipant.setMicrophoneEnabled(!muted);
      this.muted = muted;
    } catch {
      // keep the previous state
    }
  }

  /** Resume blocked playback; must run inside a user gesture. */
  async startAudio(): Promise<void> {
    if (!this.room) return;
    try {
      await this.room.startAudio();
    } finally {
      this.options.onAudioBlocked?.(!this.room?.canPlaybackAudio);
    }
  }

  /** Leave the room (idempotent). */
  hangUp(): void {
    const room = this.room;
    this.room = null;
    this.clearAssistantTimer();
    this.stopLevelMeter();
    this.audioEls.forEach((el) => el.remove());
    this.audioEls = [];
    if (room) {
      this.unbind(room);
      void Promise.resolve(room.disconnect()).catch(() => {});
    }
    if (this.state !== "ended" && this.state !== "idle") {
      this.setState("ended");
      this.options.onEnded?.();
    }
  }

  // ── internals ────────────────────────────────────────────────────────────

  private setState(state: ShopCallState) {
    if (this.state === state) return;
    this.state = state;
    this.options.onState?.(state);
  }

  private isAgent(p: Participant, lk?: typeof import("livekit-client") | null): boolean {
    const loadedLk = lk ?? this.lk;
    if (loadedLk?.ParticipantKind && (p.kind as unknown) === loadedLk.ParticipantKind.AGENT) {
      return true;
    }
    if ((p.kind as unknown) === 4 || (p.kind as unknown) === "agent") return true;
    if (typeof p.identity === "string" && p.identity.startsWith("agent")) return true;
    return false;
  }

  private markAssistantJoined() {
    this.assistantJoined = true;
    this.clearAssistantTimer();
  }

  private clearAssistantTimer() {
    if (this.assistantTimer) {
      clearTimeout(this.assistantTimer);
      this.assistantTimer = null;
    }
  }

  private registerShopStreamHandler(room: LiveKitRoom) {
    if (
      typeof (room as unknown as { registerTextStreamHandler?: unknown })
        .registerTextStreamHandler !== "function"
    ) {
      return;
    }
    try {
      room.registerTextStreamHandler(
        "rqeeb.shop",
        async (reader: { readAll: () => Promise<string> }, from: { identity: string }) => {
          const sender = room.remoteParticipants.get(from.identity);
          if (!sender || !this.isAgent(sender)) return; // only the assistant drives the cards
          let message: ShopStreamMessage;
          try {
            message = JSON.parse(await reader.readAll()) as ShopStreamMessage;
          } catch {
            return;
          }
          if (message.v !== 1 || message.seq <= this.lastShopSeq) return;
          this.lastShopSeq = message.seq;
          this.options.onShopMessage?.(message);
        },
      );
    } catch {
      // ignore if stream handler registration fails in test environment
    }
  }

  private bind(room: LiveKitRoom, lk: typeof import("livekit-client")) {
    const { RoomEvent } = lk;
    const on = <A extends unknown[]>(event: string, fn: (...args: A) => void) => {
      (room as unknown as { on: (e: string, f: (...args: A) => void) => void }).on(event, fn);
      this.handlers.push([event, fn as unknown as AnyHandler]);
    };

    on<[RemoteTrack]>(RoomEvent.TrackSubscribed, (track) => {
      if (track.kind !== lk.Track.Kind.Audio || typeof document === "undefined") return;
      const el = track.attach();
      el.style.display = "none";
      el.setAttribute("data-shop-advisor-audio", "");
      document.body.appendChild(el);
      this.audioEls.push(el);
    });

    on<[RemoteTrack]>(RoomEvent.TrackUnsubscribed, (track) => {
      try {
        track.detach().forEach((el) => {
          el.remove();
          this.audioEls = this.audioEls.filter((x) => x !== el);
        });
      } catch {
        // already detached
      }
    });

    on<[Participant]>(RoomEvent.ParticipantConnected, (p) => {
      if (this.isAgent(p, lk)) {
        this.markAssistantJoined();
      }
    });

    on<[Participant[]]>(RoomEvent.ActiveSpeakersChanged, (speakers) => {
      const local = room.localParticipant?.identity;
      const speaking = speakers.some((p) => p.identity !== local && this.isAgent(p, lk));
      this.options.onAgentSpeaking?.(speaking);
    });

    on(RoomEvent.AudioPlaybackStatusChanged, () =>
      this.options.onAudioBlocked?.(!room.canPlaybackAudio),
    );

    // Call state & captions: rqeeb.events (LiveKit data packets)
    on<[Uint8Array, Participant | undefined, unknown, string | undefined]>(
      RoomEvent.DataReceived,
      (payload, _participant, _kind, topic) => {
        if (topic !== "rqeeb.events") return;
        try {
          const text = new TextDecoder().decode(payload);
          const data = JSON.parse(text) as Record<string, unknown>;
          if (!data || typeof data !== "object") return;

          if (data.type === "call.started") {
            this.markAssistantJoined();
          } else if (data.type === "state" && typeof data.state === "string") {
            this.options.onAssistantState?.(data.state as AssistantLiveState);
          } else if (data.type === "turn" && data.role && data.text) {
            this.options.onCaptionTurn?.({
              role: data.role === "user" ? "user" : "assistant",
              text: String(data.text).slice(0, 1000),
            });
          } else if (data.type === "call.ending") {
            this.options.onCallEnding?.({
              outcome: typeof data.outcome === "string" ? data.outcome : undefined,
              seconds: typeof data.seconds === "number" ? data.seconds : undefined,
            });
          }
        } catch {
          // ignore malformed data packet
        }
      },
    );

    on(RoomEvent.Reconnecting, () => this.setState("reconnecting"));
    on(RoomEvent.Reconnected, () => this.setState("connected"));
    on(RoomEvent.Disconnected, () => {
      if (!this.room) return;
      this.hangUp();
    });
  }

  private unbind(room: LiveKitRoom) {
    const r = room as unknown as { off?: (e: string, f: AnyHandler) => void };
    for (const [event, fn] of this.handlers) r.off?.(event, fn);
    this.handlers = [];
  }

  private startLevelMeter() {
    if (!this.options.onMicLevel) return;
    this.levelTimer = setInterval(() => {
      const level = this.room?.localParticipant?.audioLevel ?? 0;
      this.options.onMicLevel?.(this.muted ? 0 : Math.min(100, Math.round(level * 100)));
    }, 150);
  }

  private stopLevelMeter() {
    if (this.levelTimer) clearInterval(this.levelTimer);
    this.levelTimer = null;
    this.options.onMicLevel?.(0);
  }
}
