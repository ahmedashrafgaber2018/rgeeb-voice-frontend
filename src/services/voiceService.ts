import { api, ApiError, API_BASE_URL, getAuthToken } from "@/lib/api";
import { endpoints } from "@/lib/endpoints";
import { bool, id, num, pickArray, pickObject, str } from "@/lib/raw-response";
import { voiceOutboundPrefixes } from "@/lib/voice/featureFlags";
import type {
  VoiceCheckoutInput,
  VoiceAgent,
  VoiceAgentInput,
  VoiceAgentTemplate,
  VoiceAgentsList,
  VoiceApiKey,
  VoiceCallDetail,
  VoiceCallOutcome,
  VoiceCallRow,
  VoiceCallsQuery,
  VoiceCallSource,
  VoiceCallToken,
  VoiceCallUpdate,
  VoiceCatalogVoice,
  VoiceConnector,
  VoiceCreatedKey,
  VoiceCreateKeyInput,
  VoiceDialect,
  VoiceDocument,
  VoiceDocumentStatus,
  VoiceGenerateParamsInput,
  VoiceGrantError,
  VoiceHttpMethod,
  VoiceLanguage,
  VoicePaginated,
  VoicePlan,
  VoiceSearchHit,
  VoiceTenant,
  VoiceTenantStatus,
  VoiceTenantUpdate,
  VoiceTool,
  VoiceToolAuth,
  VoiceToolInput,
  VoiceToolParam,
  VoiceToolParamType,
  VoiceToolTestInput,
  VoiceToolTestResult,
  VoiceTranscriptRole,
  VoiceUpdateKeyInput,
  VoiceUpgradeInput,
  VoiceUpgradeResult,
  VoiceUsage,
  VoiceUsagePeriod,
  VoiceWidgetSnippet,
  VoiceNumber,
  VoiceAvailableNumber,
  SuperviseTokenResponse,
  LiveCallSnapshot,
  VoiceAgentState,
  OutboundCallPayload,
  OutboundCallResponse,
} from "@/types/voice";

// ── Mapping Helpers ────────────────────────────────────────────────────────

function assertSuccess(raw: unknown): void {
  if (raw && typeof raw === "object") {
    const d = raw as Record<string, unknown>;
    if (d.status === false && d.message) {
      throw new Error(String(d.message));
    }
  }
}

function mapApiKey(raw: unknown): VoiceApiKey {
  const d = pickObject(raw);
  const allowed = Array.isArray(d.allowed_domains)
    ? (d.allowed_domains as unknown[]).map(String)
    : [];
  return {
    id: String(id(d) ?? str(d, "prefix") ?? ""),
    kind: "publishable",
    prefix: str(d, "prefix") ?? "",
    allowed_domains: allowed,
    last_used_at: str(d, "last_used_at") ?? null,
    revoked_at: str(d, "revoked_at") ?? null,
  };
}

function mapTenant(raw: unknown): VoiceTenant {
  const d = pickObject(raw);
  const limitsRaw = pickObject(d.limits);
  const onboardingRaw = pickObject(d.onboarding);
  const keysRaw = Array.isArray(d.keys) ? d.keys : [];

  const sdRaw = pickObject(d.scheduled_downgrade);
  const scheduled_downgrade =
    d.scheduled_downgrade && typeof d.scheduled_downgrade === "object"
      ? {
          plan: (str(sdRaw, "plan") ?? "starter") as VoicePlan,
          from_plan: (str(sdRaw, "from_plan") ?? "growth") as VoicePlan,
          effective_at: str(sdRaw, "effective_at") ?? "",
          scheduled_at: str(sdRaw, "scheduled_at") ?? "",
        }
      : null;

  return {
    tenant_id: str(d, "tenant_id", "id") ?? "",
    plan: (str(d, "plan") ?? "starter") as VoicePlan,
    status: (str(d, "status") ?? "active") as VoiceTenantStatus,
    suspension_source: (str(d, "suspension_source") as VoiceTenant["suspension_source"]) ?? null,
    period_start: str(d, "period_start") ?? new Date().toISOString(),
    period_end: str(d, "period_end") ?? new Date().toISOString(),
    minutes_included: num(d, "minutes_included") ?? 0,
    minutes_used: num(d, "minutes_used") ?? 0,
    minutes_left: num(d, "minutes_left") ?? 0,
    overage_allowed: bool(d, "overage_allowed") ?? false,
    overage_minutes: num(d, "overage_minutes") ?? 0,
    scheduled_downgrade,
    scheduled_downgrade_plan:
      scheduled_downgrade?.plan ?? (str(d, "scheduled_downgrade_plan") as VoicePlan) ?? null,
    scheduled_downgrade_boundary:
      scheduled_downgrade?.effective_at ?? str(d, "scheduled_downgrade_boundary") ?? null,
    language_default: (str(d, "language_default") ?? "ar") as VoiceLanguage,
    timezone: str(d, "timezone") ?? "Asia/Riyadh",
    retention_days: num(d, "retention_days") ?? 90,
    keys: keysRaw.map(mapApiKey),
    limits: {
      max_call_seconds: num(limitsRaw, "max_call_seconds") ?? 300,
      max_concurrent_calls: num(limitsRaw, "max_concurrent_calls") ?? 5,
      max_documents: num(limitsRaw, "max_documents") ?? 20,
      max_document_mb: num(limitsRaw, "max_document_mb") ?? 25,
      max_storage_mb: num(limitsRaw, "max_storage_mb") ?? 50,
      max_agents: num(limitsRaw, "max_agents") ?? 1,
      max_tools: num(limitsRaw, "max_tools") ?? 3,
      alert_calls: bool(limitsRaw, "alert_calls") ?? false,
    },
    onboarding: {
      has_document: bool(onboardingRaw, "has_document") ?? false,
      has_agent: bool(onboardingRaw, "has_agent") ?? false,
      has_key: bool(onboardingRaw, "has_key") ?? false,
      first_call_at: str(onboardingRaw, "first_call_at") ?? null,
    },
  };
}

function mapCatalogVoice(raw: unknown): VoiceCatalogVoice {
  const d = pickObject(raw);
  return {
    voice_id: str(d, "voice_id", "id") ?? "",
    name: str(d, "name") ?? "",
    language: (str(d, "language") ?? "ar") as VoiceLanguage,
    dialect: (str(d, "dialect") as VoiceDialect) ?? null,
    gender: str(d, "gender") === "female" ? "female" : "male",
    preview_url: str(d, "preview_url") ?? null,
  };
}

function mapAgent(raw: unknown): VoiceAgent {
  const d = pickObject(raw);
  const docIds = Array.isArray(d.document_ids) ? (d.document_ids as unknown[]).map(String) : [];
  const toolIds = Array.isArray(d.tool_ids) ? (d.tool_ids as unknown[]).map(String) : [];

  return {
    agent_id: str(d, "agent_id", "id") ?? "",
    is_default: bool(d, "is_default") ?? false,
    name: str(d, "name") ?? "",
    language: (str(d, "language") ?? "ar") as VoiceLanguage,
    dialect: (str(d, "dialect") as VoiceDialect) ?? null,
    voice_id: str(d, "voice_id") ?? "",
    voice_id_en: str(d, "voice_id_en") ?? null,
    max_concurrent_calls: num(d, "max_concurrent_calls") ?? undefined,
    no_answer_message: str(d, "no_answer_message") ?? null,
    outbound_greeting: str(d, "outbound_greeting") ?? null,
    greeting: str(d, "greeting") ?? "",
    instructions: str(d, "instructions") ?? "",
    max_call_seconds: num(d, "max_call_seconds") ?? 300,
    is_active: bool(d, "is_active") ?? true,
    document_ids: docIds,
    tool_ids: toolIds,
    created_at: str(d, "created_at"),
    updated_at: str(d, "updated_at"),
  };
}

function mapDocument(raw: unknown): VoiceDocument {
  const d = pickObject(raw);
  const agentIds = Array.isArray(d.agent_ids) ? (d.agent_ids as unknown[]).map(String) : [];
  return {
    id: String(id(d) ?? str(d, "document_id") ?? ""),
    filename: str(d, "filename", "name") ?? "document",
    mime: str(d, "mime", "type") ?? "application/pdf",
    bytes: num(d, "bytes", "size") ?? 0,
    chunks: num(d, "chunks") ?? 0,
    status: (str(d, "status") ?? "processing") as VoiceDocumentStatus,
    agent_ids: agentIds,
    created_at: str(d, "created_at") ?? new Date().toISOString(),
    error: str(d, "error") ?? null,
  };
}

function mapTool(raw: unknown): VoiceTool {
  const d = pickObject(raw);
  const paramsRaw = Array.isArray(d.params) ? d.params : [];
  const headersRaw =
    d.headers && typeof d.headers === "object" ? (d.headers as Record<string, unknown>) : {};
  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(headersRaw)) {
    headers[k] = String(v ?? "");
  }

  const authRaw = pickObject(d.auth);
  const authType = (str(authRaw, "type") ?? "none") as VoiceToolAuth["type"];
  let auth: VoiceToolAuth = { type: "none" };
  if (authType === "bearer") {
    auth = { type: "bearer", token: str(authRaw, "token") ?? "" };
  } else if (authType === "basic") {
    auth = {
      type: "basic",
      username: str(authRaw, "username") ?? "",
      password: str(authRaw, "password") ?? "",
    };
  } else if (authType === "api_key") {
    auth = {
      type: "api_key",
      header: str(authRaw, "header") ?? "",
      token: str(authRaw, "token") ?? "",
    };
  }

  return {
    tool_id: str(d, "tool_id", "id") ?? "",
    name: str(d, "name") ?? "",
    description: str(d, "description") ?? "",
    method: (str(d, "method") ?? "GET") as VoiceHttpMethod,
    url: str(d, "url") ?? "",
    headers,
    params: paramsRaw.map((p: unknown) => {
      const po = pickObject(p);
      return {
        name: str(po, "name") ?? "",
        type: (str(po, "type") ?? "string") as VoiceToolParamType,
        required: bool(po, "required") ?? false,
        description: str(po, "description") ?? "",
      };
    }),
    auth,
    is_active: bool(d, "is_active") ?? true,
    created_at: str(d, "created_at"),
    updated_at: str(d, "updated_at"),
  };
}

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

function mapUsage(raw: unknown): VoiceUsage {
  const d = pickObject(raw);
  const dailyRaw = Array.isArray(d.daily) ? d.daily : [];
  const byOutcomeRaw = pickObject(d.by_outcome);
  const byIntentRaw = Array.isArray(d.by_intent) ? d.by_intent : [];

  const by_outcome: Partial<Record<VoiceCallOutcome, number>> = {};
  for (const [k, v] of Object.entries(byOutcomeRaw)) {
    by_outcome[k as VoiceCallOutcome] = typeof v === "number" ? v : Number(v) || 0;
  }

  return {
    period_start: str(d, "period_start") ?? new Date().toISOString(),
    period_end: str(d, "period_end") ?? new Date().toISOString(),
    minutes_included: num(d, "minutes_included") ?? 0,
    minutes_used: num(d, "minutes_used") ?? 0,
    overage_minutes: num(d, "overage_minutes") ?? 0,
    daily: dailyRaw.map((dayItem: unknown) => {
      const dy = pickObject(dayItem);
      return {
        day: str(dy, "day") ?? "",
        calls: num(dy, "calls") ?? 0,
        minutes: num(dy, "minutes") ?? 0,
      };
    }),
    by_outcome,
    by_intent: byIntentRaw.map((it: unknown) => {
      const io = pickObject(it);
      return {
        intent: str(io, "intent") ?? "unknown",
        count: num(io, "count") ?? 0,
      };
    }),
  };
}

// ── Voice Service API ──────────────────────────────────────────────────────

export async function fetchVoiceTenant(): Promise<VoiceTenant> {
  const raw = await api.get<unknown>(endpoints.voice.tenant);
  return mapTenant(raw);
}

export async function updateVoiceTenant(input: VoiceTenantUpdate): Promise<VoiceTenant> {
  const raw = await api.put<unknown>(endpoints.voice.tenant, input);
  assertSuccess(raw);
  return mapTenant(raw);
}

/**
 * Creates a publishable key.
 * NOTE: The returned `key` is sent ONLY ONCE and must NOT enter the React Query cache.
 */
export async function createVoiceKey(input: VoiceCreateKeyInput): Promise<VoiceCreatedKey> {
  const raw = await api.post<unknown>(endpoints.voice.keys, input);
  const d = pickObject(raw);
  const allowed = Array.isArray(d.allowed_domains)
    ? (d.allowed_domains as unknown[]).map(String)
    : input.allowed_domains;

  return {
    id: String(id(d) ?? str(d, "id") ?? ""),
    prefix: str(d, "prefix") ?? "",
    key: str(d, "key") ?? "",
    allowed_domains: allowed,
  };
}

export async function updateVoiceKey(
  idVal: string,
  input: VoiceUpdateKeyInput,
): Promise<VoiceApiKey> {
  const raw = await api.put<unknown>(endpoints.voice.key(idVal), input);
  return mapApiKey(raw);
}

export async function revokeVoiceKey(idVal: string): Promise<void> {
  await api.delete<unknown>(endpoints.voice.key(idVal));
}

export async function fetchVoiceAgents(): Promise<VoiceAgentsList> {
  const raw = await api.get<unknown>(endpoints.voice.agents);
  const d = pickObject(raw);
  const agentsRaw = Array.isArray(d.agents) ? d.agents : Array.isArray(raw) ? raw : [];
  const voicesRaw = Array.isArray(d.voices) ? d.voices : [];

  return {
    agents: agentsRaw.map(mapAgent),
    voices: voicesRaw.map(mapCatalogVoice),
  };
}

function parseLocalizedText(raw: unknown): { ar: string; en: string } {
  if (typeof raw === "string") {
    return { ar: raw, en: raw };
  }
  const o = pickObject(raw);
  const ar = str(o, "ar") ?? "";
  const en = str(o, "en") ?? "";
  return { ar: ar || en, en: en || ar };
}

export async function fetchAgentTemplates(): Promise<VoiceAgentTemplate[]> {
  try {
    const raw = await api.get<unknown>(endpoints.voice.agentTemplates);
    const arr = pickArray(raw);
    return arr.map((item) => {
      const d = pickObject(item);
      return {
        key: str(d, "key") ?? "",
        name: parseLocalizedText(d.name),
        description: parseLocalizedText(d.description),
        greeting: parseLocalizedText(d.greeting),
        instructions: parseLocalizedText(d.instructions),
      };
    });
  } catch {
    return [];
  }
}

export async function fetchVoiceAgent(idVal: string): Promise<VoiceAgent> {
  const raw = await api.get<unknown>(endpoints.voice.agent(idVal));
  return mapAgent(raw);
}

export async function createVoiceAgent(input: VoiceAgentInput): Promise<VoiceAgent> {
  const raw = await api.post<unknown>(endpoints.voice.agents, input);
  return mapAgent(raw);
}

export async function updateVoiceAgent(
  idVal: string,
  input: Partial<VoiceAgentInput>,
): Promise<VoiceAgent> {
  const raw = await api.put<unknown>(endpoints.voice.agent(idVal), input);
  return mapAgent(raw);
}

export async function deleteVoiceAgent(idVal: string): Promise<void> {
  await api.delete<unknown>(endpoints.voice.agent(idVal));
}

/** A token response without the LiveKit `url` is a backend misconfiguration — never guess a host. */
export const VOICE_LIVE_URL_MISSING = "voice_live_url_missing";
function liveUrlMissingError(): ApiError {
  return new ApiError(0, VOICE_LIVE_URL_MISSING, { message: VOICE_LIVE_URL_MISSING });
}

export async function fetchAgentTestToken(idVal: string): Promise<VoiceCallToken> {
  const raw = await api.post<unknown>(endpoints.voice.agentTestToken(idVal));
  const d = pickObject(raw);
  const url = str(d, "url") || str(d, "livekit_url") || str(d, "server_url") || str(d, "ws_url");
  if (!url) throw liveUrlMissingError();
  return {
    token: str(d, "token") ?? "",
    url,
    room: str(d, "room") ?? "",
    max_seconds: num(d, "max_seconds") ?? 120,
    language: (str(d, "language") ?? "ar") as VoiceLanguage,
  };
}

export async function fetchVoiceDocuments(): Promise<VoiceDocument[]> {
  const raw = await api.get<unknown>(endpoints.voice.documents);
  return pickArray(raw).map(mapDocument);
}

export async function uploadVoiceDocument(
  file: File,
  agentIds: string[],
  onProgress?: (pct: number) => void,
  signal?: AbortSignal,
): Promise<VoiceDocument> {
  const formData = new FormData();
  formData.append("file", file);
  for (const aid of agentIds) {
    formData.append("agent_ids[]", aid);
  }

  return new Promise<VoiceDocument>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const url = `${API_BASE_URL}${endpoints.voice.documents}`;

    xhr.open("POST", url, true);
    xhr.responseType = "json";

    const token = getAuthToken();
    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    }
    xhr.setRequestHeader("Accept", "application/json");

    if (signal) {
      signal.addEventListener("abort", () => {
        xhr.abort();
        reject(new DOMException("Aborted", "AbortError"));
      });
    }

    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.round((event.loaded / event.total) * 100);
          onProgress(percent);
        }
      };
    }

    xhr.onload = () => {
      const status = xhr.status;
      const resp = xhr.response;
      if (status >= 200 && status < 300) {
        resolve(mapDocument(resp));
      } else {
        const errorMsg = resp?.message || resp?.error || `Upload failed with status ${status}`;
        reject(new ApiError(status, errorMsg, resp));
      }
    };

    xhr.onerror = () => {
      reject(new ApiError(0, "Network error during upload", null));
    };

    xhr.send(formData);
  });
}

export async function deleteVoiceDocument(idVal: string): Promise<void> {
  await api.delete<unknown>(endpoints.voice.document(idVal));
}

export async function searchVoiceDocuments(query: string): Promise<VoiceSearchHit[]> {
  const raw = await api.post<unknown>(endpoints.voice.documentsSearch, {
    query,
  });
  return pickArray(raw).map((item) => {
    const d = pickObject(item);
    return {
      document_id: str(d, "document_id", "id") ?? "",
      filename: str(d, "filename", "name") ?? "",
      score: num(d, "score") ?? 0,
      snippet: str(d, "snippet") ?? "",
    };
  });
}

export async function fetchVoiceTools(): Promise<VoiceTool[]> {
  const raw = await api.get<unknown>(endpoints.voice.tools);
  return pickArray(raw).map(mapTool);
}

export async function fetchVoiceTool(idVal: string): Promise<VoiceTool> {
  const raw = await api.get<unknown>(endpoints.voice.tool(idVal));
  return mapTool(raw);
}

export async function createVoiceTool(input: VoiceToolInput): Promise<VoiceTool> {
  const raw = await api.post<unknown>(endpoints.voice.tools, input);
  assertSuccess(raw);
  return mapTool(raw);
}

export async function updateVoiceTool(
  idVal: string,
  input: Partial<VoiceToolInput>,
): Promise<VoiceTool> {
  const raw = await api.put<unknown>(endpoints.voice.tool(idVal), input);
  assertSuccess(raw);
  return mapTool(raw);
}

export async function deleteVoiceTool(idVal: string): Promise<void> {
  await api.delete<unknown>(endpoints.voice.tool(idVal));
}

export async function testVoiceTool(
  idVal: string,
  input: VoiceToolTestInput,
): Promise<VoiceToolTestResult> {
  const raw = await api.post<unknown>(endpoints.voice.toolTest(idVal), input);
  const d = pickObject(raw);
  return {
    status: num(d, "status") ?? 200,
    latency_ms: num(d, "latency_ms") ?? 0,
    body_preview: str(d, "body_preview") ?? "",
  };
}

export async function generateVoiceToolParams(
  input: VoiceGenerateParamsInput,
): Promise<VoiceToolParam[]> {
  const raw = await api.post<unknown>(endpoints.voice.toolsGenerateParams, input);
  return pickArray(raw).map((p) => {
    const po = pickObject(p);
    return {
      name: str(po, "name") ?? "",
      type: (str(po, "type") ?? "string") as VoiceToolParamType,
      required: bool(po, "required") ?? false,
      description: str(po, "description") ?? "",
    };
  });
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

export async function fetchVoiceUsage(period?: VoiceUsagePeriod): Promise<VoiceUsage> {
  const raw = await api.get<unknown>(endpoints.voice.usage, {
    query: period ? { period } : undefined,
  });
  return mapUsage(raw);
}

export async function fetchWidgetSnippet(): Promise<VoiceWidgetSnippet> {
  const raw = await api.get<unknown>(endpoints.voice.widgetSnippet);
  const d = pickObject(raw);
  return {
    snippet: str(d, "snippet") ?? "",
    key_prefix: str(d, "key_prefix") ?? "",
    script_url: str(d, "script_url") ?? "",
    test_key: str(d, "test_key"),
  };
}

export async function upgradeVoicePlan(input: VoiceUpgradeInput): Promise<VoiceUpgradeResult> {
  const raw = await api.post<unknown>(endpoints.voice.upgrade, input);
  const rawObj = pickObject(raw);
  const dataObj = pickObject(rawObj.data);
  const paymentUrl =
    str(dataObj, "payment_url", "payment_link") ?? str(rawObj, "payment_url", "payment_link") ?? "";
  const backendMsg = str(dataObj, "message") || str(rawObj, "message");
  return {
    payment_url: paymentUrl,
    payment_link: paymentUrl,
    message: backendMsg || undefined,
  };
}

export async function fetchVoiceConnectors(): Promise<VoiceConnector[]> {
  const raw = await api.get<unknown>(endpoints.voice.connectors);
  return pickArray(raw).map((c) => {
    const co = pickObject(c);
    const fieldsRaw = Array.isArray(co.fields) ? co.fields : [];
    const templateRaw = pickObject(co.tool_template);
    const paramsRaw = Array.isArray(templateRaw.params) ? templateRaw.params : [];

    return {
      key: str(co, "key") ?? "",
      name: str(co, "name") ?? "",
      description: str(co, "description") ?? "",
      logo_url: str(co, "logo_url") ?? null,
      category: (str(co, "category") ?? "pos") as VoiceConnector["category"],
      available: bool(co, "available") ?? true,
      unavailable_reason: str(co, "unavailable_reason") ?? null,
      requires: Array.isArray(co.requires) ? (co.requires as unknown[]).map(String) : [],
      fields: fieldsRaw.map((f: unknown) => {
        const fo = pickObject(f);
        const optionsRaw = Array.isArray(fo.options) ? fo.options : undefined;
        return {
          name: str(fo, "name") ?? "",
          label: str(fo, "label") ?? "",
          type: (str(fo, "type") ?? "text") as "text" | "secret" | "select",
          required: bool(fo, "required") ?? false,
          options: optionsRaw?.map((o: unknown) => {
            const oo = pickObject(o);
            return {
              value: str(oo, "value") ?? "",
              label: str(oo, "label") ?? "",
            };
          }),
        };
      }),
      tool_template: {
        name: str(templateRaw, "name") ?? "",
        description: str(templateRaw, "description") ?? "",
        method: (str(templateRaw, "method") ?? "GET") as VoiceHttpMethod,
        url: str(templateRaw, "url") ?? "",
        params: paramsRaw.map((p: unknown) => {
          const po = pickObject(p);
          return {
            name: str(po, "name") ?? "",
            type: (str(po, "type") ?? "string") as VoiceToolParamType,
            required: bool(po, "required") ?? false,
            description: str(po, "description") ?? "",
          };
        }),
        is_active: bool(templateRaw, "is_active") ?? true,
      },
    };
  });
}

/**
 * Install a pre-configured connector template as a Voice tool (§10).
 * Endpoint: POST /api/customer/voice/connectors/{key}/install
 * Payload body: {"fields": {...}}
 */
export async function installVoiceConnector(
  key: string,
  fields: Record<string, unknown> = {},
): Promise<VoiceTool> {
  const res = await api.post<unknown>(endpoints.voice.connectorInstall(key), {
    fields,
  });
  return mapTool(res);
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
 * Translates backend grant / billing / validation error codes to localized strings.
 */
export function voiceErrorMessage(
  err: unknown,
  t?: (key: string, fallback: string) => string,
): string {
  const translate = (key: string, fallback: string): string => {
    if (t) {
      return t(key, fallback);
    }
    return fallback || key;
  };

  if (!err) {
    return translate("errors.generic", "An unexpected error occurred. Please try again.");
  }

  if (typeof err === "string" && err.trim()) {
    return err;
  }

  const anyErr = err as {
    body?: unknown;
    response?: { data?: unknown };
    message?: unknown;
  };
  const rawBody = (anyErr?.body ?? anyErr?.response?.data) as Record<string, unknown> | undefined;

  // 1. Validation errors array/object from backend (Laravel/Express standard)
  if (rawBody?.errors && typeof rawBody.errors === "object") {
    const fieldErrors = Array.isArray(rawBody.errors)
      ? rawBody.errors
          .filter((v: unknown): v is string => typeof v === "string")
          .slice(0, 3)
          .join("; ")
      : Object.values(rawBody.errors as Record<string, unknown>)
          .flat()
          .filter((v: unknown): v is string => typeof v === "string" && Boolean(v.trim()))
          .slice(0, 3)
          .join("; ");
    if (fieldErrors) return fieldErrors;
  }

  // 2. Direct backend message/error from response body
  const bodyMsg = rawBody?.message ?? rawBody?.error ?? rawBody?.detail ?? rawBody?.msg;
  if (typeof bodyMsg === "string" && bodyMsg.trim()) {
    const knownCodes: (VoiceGrantError | string)[] = [
      "revoked_key",
      "domain_not_allowed",
      "quota_exceeded",
      "past_due",
      "suspended",
      "tenant_not_found",
      "concurrency_limit",
      "no_active_agent",
      "voice_tenant_missing",
      "voice_tenant_not_active",
      "voice_wildcard_too_broad",
      "voice_overage_unavailable",
      "voice_plan_invalid",
      "voice_plan_not_downgrade",
      "voice_plan_downgrade_unavailable",
      "voice_plan_downgrade_voice_only",
      "voice_plan_downgrade_not_due",
      "voice_plan_checkout_mismatch",
      "voice_tool_url_secret_in_query",
      "voice_agent_limit_reached",
      "voice_storage_limit_reached",
      "processing_timeout",
      "no_text",
      "docx_too_large",
      "voice_plan_required",
      "voice_phone_number_required",
      "voice_connector_unavailable",
    ];
    if (bodyMsg === VOICE_LIVE_URL_MISSING) {
      return translate("voice.live.connectFailed", "Could not join the call audio.");
    }
    if (knownCodes.includes(bodyMsg)) {
      return translate(`voice.errors.${bodyMsg}`, bodyMsg);
    }
    return bodyMsg;
  }

  // 3. Fallback to error.message
  if (typeof anyErr?.message === "string" && anyErr.message.trim()) {
    const knownCodes: VoiceGrantError[] = [
      "revoked_key",
      "domain_not_allowed",
      "quota_exceeded",
      "past_due",
      "suspended",
      "tenant_not_found",
      "concurrency_limit",
      "no_active_agent",
    ];
    if (knownCodes.includes(anyErr.message as VoiceGrantError)) {
      return translate(`voice.errors.${anyErr.message}`, anyErr.message);
    }
    return anyErr.message;
  }

  return translate("errors.generic", "An unexpected error occurred. Please try again.");
}

// ── Phase 2 Services ───────────────────────────────────────────────────────

/**
 * Supervise / LiveKit takeover token for an active call (§6).
 * Endpoint: POST /api/customer/voice/calls/{call_id}/supervise-token
 * Body: {"can_speak": boolean} (required boolean)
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
 * Phone numbers assigned to the tenant.
 */
export async function fetchVoiceNumbers(): Promise<VoiceNumber[]> {
  const res = await api.get<unknown>(endpoints.voice.numbers);
  const arr = pickArray(res);
  return arr.map((item) => {
    const o = pickObject(item);
    return {
      id: String(id(o) ?? str(o, "id") ?? ""),
      e164: str(o, "e164") || "",
      country: str(o, "country") || "SA",
      agent_id: str(o, "agent_id") || null,
      agent_name: str(o, "agent_name") || null,
      status: (str(o, "status") || "active") as VoiceNumber["status"],
      monthly_price: num(o, "monthly_price") ?? 50,
      created_at: str(o, "created_at") || new Date().toISOString(),
    };
  });
}

/**
 * Fetch available Saudi phone numbers to buy.
 */
export async function fetchAvailableVoiceNumbers(country = "SA"): Promise<VoiceAvailableNumber[]> {
  const res = await api.get<unknown>(endpoints.voice.availableNumbers, {
    query: { country },
  });
  const arr = pickArray(res);
  if (arr.length === 0) {
    // Return standard fallback demo available numbers if backend has empty inventory
    return [
      { e164: "+966501234567", country: "SA", monthly_price: 50 },
      { e164: "+966559876543", country: "SA", monthly_price: 50 },
      { e164: "+966542223344", country: "SA", monthly_price: 50 },
      { e164: "+966567890123", country: "SA", monthly_price: 50 },
    ];
  }
  return arr.map((item) => {
    const o = pickObject(item);
    return {
      e164: str(o, "e164") || "",
      country: str(o, "country") || country,
      monthly_price: num(o, "monthly_price") ?? 50,
    };
  });
}

/**
 * Buy and provision a new phone number.
 */
export async function buyVoiceNumber(payload: {
  e164: string;
  agent_id?: string;
}): Promise<{ number: VoiceNumber; payment_url?: string }> {
  const res = await api.post<unknown>(endpoints.voice.numbers, payload);
  const data = pickObject(res);
  return {
    number: {
      id: String(id(data) ?? str(data, "id") ?? crypto.randomUUID()),
      e164: str(data, "e164") || payload.e164,
      country: str(data, "country") || "SA",
      agent_id: str(data, "agent_id") || payload.agent_id || null,
      status: "active",
      monthly_price: num(data, "monthly_price") ?? 50,
      created_at: str(data, "created_at") || new Date().toISOString(),
    },
    payment_url: str(data, "payment_url"),
  };
}

/**
 * Update assigned agent for a phone number.
 */
export async function updateVoiceNumber(
  numberId: string,
  payload: { agent_id?: string | null },
): Promise<VoiceNumber> {
  const res = await api.put<unknown>(endpoints.voice.number(numberId), payload);
  const data = pickObject(res);
  return {
    id: String(id(data) ?? str(data, "id") ?? numberId),
    e164: str(data, "e164") || "",
    country: str(data, "country") || "SA",
    agent_id: str(data, "agent_id") || payload.agent_id || null,
    status: (str(data, "status") || "active") as VoiceNumber["status"],
    monthly_price: num(data, "monthly_price") ?? 50,
    created_at: str(data, "created_at") || new Date().toISOString(),
  };
}

/**
 * Release a phone number.
 */
export async function releaseVoiceNumber(numberId: string): Promise<{ ok: boolean }> {
  await api.delete(endpoints.voice.number(numberId));
  return { ok: true };
}

/**
 * Initiate an automated outbound call to a supervisor or customer (§7).
 * Endpoint: POST /api/customer/voice/calls/outbound
 * Body: {"agent_id": "...", "to_e164": "+9665XXXXXXXX", "context": {...}}
 * Destination number must start with allowed prefix (default +966) and is never returned.
 */
export async function startOutboundCall(
  payload: OutboundCallPayload,
): Promise<OutboundCallResponse> {
  // Callers normalise to E.164 themselves (OutboundCallDialog); this only fixes a bare local
  // number using the first allowed prefix (`NEXT_PUBLIC_VOICE_OUTBOUND_PREFIXES`, default +966).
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
  // The call row only exists once the runtime posts calls/ended; a missing id is `null`,
  // never a made-up one (a synthetic id would only ever lead to a 404 call page).
  return {
    request_id: num(data, "request_id"),
    call_id: str(data, "call_id") || null,
    status: str(data, "status") || "placed",
  };
}

/**
 * Schedule a plan downgrade at the end of the current billing period boundary (§8).
 * Endpoint: POST /api/customer/voice/downgrade
 */
export async function scheduleVoiceDowngrade(
  plan: VoicePlan,
): Promise<{ status: boolean; message?: string }> {
  const res = await api.post<unknown>(endpoints.voice.downgrade, { plan });
  return envelopeStatus(res);
}

/** `{status, message}` of the standard envelope (the top level, not `data`); absent = success. */
function envelopeStatus(res: unknown): { status: boolean; message?: string } {
  const top = res && typeof res === "object" ? (res as Record<string, unknown>) : {};
  return {
    status: typeof top.status === "boolean" ? top.status : true,
    message: typeof top.message === "string" ? top.message : undefined,
  };
}

/**
 * Cancel a previously scheduled plan downgrade (§8).
 * Endpoint: DELETE /api/customer/voice/downgrade
 */
export async function cancelVoiceDowngrade(): Promise<{ status: boolean; message?: string }> {
  const res = await api.delete<unknown>(endpoints.voice.downgrade);
  return envelopeStatus(res);
}

/**
 * Pay for the plan that is due: first payment, a due renewal, or the scheduled lower plan once its
 * `scheduled_downgrade.effective_at` has passed (§8). Refused with `voice_plan_downgrade_not_due`
 * before the boundary and `voice_plan_checkout_mismatch` for a plan other than the scheduled one.
 * Endpoint: POST /api/customer/voice/checkout
 */
export async function checkoutVoicePlan(input: VoiceCheckoutInput): Promise<VoiceUpgradeResult> {
  const raw = await api.post<unknown>(endpoints.voice.checkout, input);
  const rawObj = pickObject(raw);
  const dataObj = pickObject(rawObj.data);
  const paymentUrl =
    str(dataObj, "payment_url", "payment_link") ?? str(rawObj, "payment_url", "payment_link") ?? "";
  return {
    payment_url: paymentUrl,
    payment_link: paymentUrl,
    message: str(dataObj, "message") || str(rawObj, "message") || undefined,
  };
}

/** True when the scheduled lower plan is due: calls are refused as `past_due` until it is paid. */
export function isScheduledDowngradeDue(
  tenant: Pick<VoiceTenant, "scheduled_downgrade"> | null | undefined,
  now: Date = new Date(),
): boolean {
  const at = tenant?.scheduled_downgrade?.effective_at;
  if (!at) return false;
  const ts = new Date(at).getTime();
  return Number.isFinite(ts) && ts <= now.getTime();
}

/** PUT /calls/{id} {assignee_id} — `null` unassigns. The backend checks the user belongs to the client. */
export async function assignVoiceCall(
  idVal: string,
  assigneeId: number | null,
): Promise<VoiceCallDetail> {
  return updateVoiceCall(idVal, { assignee_id: assigneeId });
}
