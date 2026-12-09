import { api } from "@/lib/api";
import { endpoints } from "@/lib/endpoints";
import { bool, id, num, pickArray, pickObject, str } from "@/lib/raw-response";
import { voiceOutboundPrefixes } from "@/lib/voice/featureFlags";
import type {
  LiveCallSnapshot,
  OutboundCallPayload,
  OutboundCallResponse,
  SuperviseTokenResponse,
  VoiceAgentState,
  VoiceCallDetail,
  VoiceCallOutcome,
  VoiceCallRow,
  VoiceCallsQuery,
  VoiceCallSource,
  VoiceCallUpdate,
  VoiceLanguage,
  VoicePaginated,
  VoiceTranscriptRole,
} from "@/types/voice";
import { liveUrlMissingError } from "./errors";

function mapCallRow(raw: unknown): VoiceCallRow {
  const d = pickObject(raw);
  return {
    id: String(id(d) ?? str(d, "call_id") ?? ""),
    agent_id: str(d, "agent_id") ?? "",
    agent_name: str(d, "agent_name") ?? "",
    source: (str(d, "source") ?? "widget") as VoiceCallSource,
    started_at: str(d, "started_at") ?? new Date().toISOString(),
    seconds: num(d, "seconds") ?? 0,
    outcome: (str(d, "outcome") ?? "answered") as VoiceCallOutcome,
    language_detected: (str(d, "language_detected") as VoiceLanguage) ?? null,
    sentiment: num(d, "sentiment") ?? null,
    intent: str(d, "intent") ?? null,
    needs_followup: bool(d, "needs_followup") ?? false,
    handled_at: str(d, "handled_at") ?? null,
    summary: str(d, "summary") ?? null,
    action_items: Array.isArray(d.action_items) ? (d.action_items as unknown[]).map(String) : [],
    caller_ref: str(d, "caller_ref") ?? null,
    assignee_id:
      d.assignee_id !== undefined
        ? d.assignee_id === null
          ? null
          : num(d, "assignee_id")
        : undefined,
  };
}

function mapCallDetail(raw: unknown): VoiceCallDetail {
  const row = mapCallRow(raw);
  const d = pickObject(raw);
  const actionItems = Array.isArray(d.action_items)
    ? (d.action_items as unknown[]).map(String)
    : [];
  const errors = Array.isArray(d.errors) ? (d.errors as unknown[]).map(String) : [];

  let transcript: VoiceCallDetail["transcript"] = null;
  if (d.transcript && typeof d.transcript === "object") {
    const tObj = pickObject(d.transcript);
    const turnsRaw = Array.isArray(tObj.turns) ? tObj.turns : [];
    transcript = {
      language: (str(tObj, "language") as VoiceLanguage) ?? undefined,
      unavailable: bool(tObj, "unavailable") ?? false,
      turns: turnsRaw.map((t: unknown) => {
        const to = pickObject(t);
        return {
          t: num(to, "t") ?? 0,
          role: (str(to, "role") ?? "agent") as VoiceTranscriptRole,
          text: str(to, "text") ?? "",
          redacted: bool(to, "redacted") ?? false,
        };
      }),
    };
  }

  return {
    ...row,
    ended_at: str(d, "ended_at") ?? null,
    summary: str(d, "summary") ?? null,
    action_items: actionItems,
    tool_calls: num(d, "tool_calls") ?? 0,
    errors,
    caller_ref: str(d, "caller_ref") ?? null,
    transcript,
  };
}

export async function fetchVoiceCalls(
  query: VoiceCallsQuery = {},
): Promise<VoicePaginated<VoiceCallRow>> {
  const sanitizedQuery = {
    ...query,
    ...(typeof query.per_page === "number"
      ? { per_page: Math.min(Math.max(1, query.per_page), 100) }
      : {}),
  };
  const raw = await api.get<unknown>(endpoints.voice.calls, {
    query: sanitizedQuery as Record<string, string | number | boolean | undefined | null>,
  });
  const d = pickObject(raw);
  const itemsRaw = pickArray(raw);
  const meta = pickObject(d.meta ?? d.pagination);

  const total = num(meta, "total") ?? num(d, "total") ?? itemsRaw.length;
  const page =
    num(meta, "current_page", "page") ?? num(d, "page", "current_page") ?? query.page ?? 1;
  const per_page = num(meta, "per_page") ?? num(d, "per_page") ?? query.per_page ?? 15;
  const last_page =
    num(meta, "last_page", "total_pages") ??
    num(d, "last_page", "total_pages") ??
    Math.max(1, Math.ceil(total / per_page));

  return {
    items: itemsRaw.map(mapCallRow),
    total,
    page,
    per_page,
    last_page,
  };
}

export async function fetchVoiceCall(idVal: string): Promise<VoiceCallDetail> {
  const raw = await api.get<unknown>(endpoints.voice.call(idVal));
  return mapCallDetail(raw);
}

export async function updateVoiceCall(
  idVal: string,
  input: VoiceCallUpdate,
): Promise<VoiceCallDetail> {
  const raw = await api.put<unknown>(endpoints.voice.call(idVal), input);
  return mapCallDetail(raw);
}

export async function markVoiceCallHandled(
  idVal: string,
  handled?: boolean,
): Promise<VoiceCallDetail> {
  const isHandled = handled === undefined ? true : handled;
  return updateVoiceCall(idVal, {
    handled: isHandled,
  });
}

/** PUT /calls/{id} {assignee_id} — `null` unassigns. The backend checks the user belongs to the client. */
export async function assignVoiceCall(
  idVal: string,
  assigneeId: number | null,
): Promise<VoiceCallDetail> {
  return updateVoiceCall(idVal, { assignee_id: assigneeId });
}

/**
 * GET /api/customer/voice/calls/{call_id}/live
 * Returns an un-cached live snapshot to restore call progress after a client reconnect (§5).
 */
export async function fetchVoiceCallLive(callId: string): Promise<LiveCallSnapshot> {
  const res = await api.get<unknown>(endpoints.voice.callLive(callId));
  const d = pickObject(res);
  const turnsRaw = Array.isArray(d.turns) ? d.turns : [];

  return {
    call_id: str(d, "call_id") ?? callId,
    state: (str(d, "state") as LiveCallSnapshot["state"]) ?? null,
    agent_id: str(d, "agent_id") ?? null,
    source: (str(d, "source") as LiveCallSnapshot["source"]) ?? null,
    started_at: str(d, "started_at") ?? null,
    agent_state: (str(d, "agent_state") as VoiceAgentState) ?? null,
    outcome: (str(d, "outcome") as LiveCallSnapshot["outcome"]) ?? null,
    handoff_reason: str(d, "handoff_reason") ?? null,
    supervisor_present: bool(d, "supervisor_present") ?? false,
    turns: turnsRaw.map((t: unknown) => {
      const to = pickObject(t);
      return {
        t: num(to, "t") ?? 0,
        role: (str(to, "role") ?? "user") as "user" | "agent" | "system",
        text: str(to, "text") ?? "",
      };
    }),
    live: bool(d, "live") ?? true,
  };
}

/**
 * Supervise / LiveKit takeover token for an active call (§6).
 * Endpoint: POST /api/customer/voice/calls/{call_id}/supervise-token
 */
export async function fetchVoiceSuperviseToken(
  callId: string,
  canSpeak = true,
): Promise<SuperviseTokenResponse> {
  const res = await api.post<unknown>(endpoints.voice.superviseToken(callId), {
    can_speak: canSpeak,
  });
  const obj = pickObject(res);
  const token = str(obj, "token") || "";
  const url = str(obj, "url", "livekit_url");
  if (!url) throw liveUrlMissingError();
  const room = str(obj, "room", "room_name") || `voice-room-${callId}`;
  const can_speak = bool(obj, "can_speak") ?? canSpeak;
  const expires_in = num(obj, "expires_in") ?? 120;

  return {
    token,
    url,
    room,
    can_speak,
    expires_in,
    room_name: room,
    livekit_url: url,
    participant: "supervisor",
  };
}

/**
 * Initiate an automated outbound call to a supervisor or customer (§7).
 * Endpoint: POST /api/customer/voice/calls/outbound
 */
export async function startOutboundCall(
  payload: OutboundCallPayload,
): Promise<OutboundCallResponse> {
  const defaultPrefix = voiceOutboundPrefixes()[0];
  const rawPhone = payload.to_e164.trim().replace(/^00/, "+");
  const normalizedPhone = rawPhone.startsWith("+")
    ? rawPhone
    : rawPhone.startsWith("0")
      ? `${defaultPrefix}${rawPhone.slice(1)}`
      : `${defaultPrefix}${rawPhone}`;

  const body = {
    agent_id: payload.agent_id,
    to_e164: normalizedPhone,
    context:
      typeof payload.context === "string" ? { reason: payload.context } : (payload.context ?? {}),
  };

  const res = await api.post<unknown>(endpoints.voice.outboundCall, body);
  const data = pickObject(res);
  return {
    request_id: num(data, "request_id"),
    call_id: str(data, "call_id") || null,
    status: str(data, "status") || "placed",
  };
}
