/** Rqeeb Voice — types copied from 00_CONTRACTS.md v1.0 & v1.1 (§1 enums, §7 payloads). Do not widen. */

// ── §1 enums ──────────────────────────────────────────────────────────────
export const VOICE_ADDON_KEY = "voice_agent" as const;
export type VoicePlan = "starter" | "growth" | "scale" | "trial";
export type VoiceTenantStatus = "active" | "past_due" | "suspended" | "cancelled";
export type ClientProductType = "full" | "voice_only";
export type VoiceKeyKind = "publishable"; // secret keys (sk_live_) are Phase 2 and never reach the console
export type VoiceCallSource = "widget" | "test" | "phone" | "outbound";
export type VoiceCallOutcome =
  "answered" | "abandoned" | "error" | "quota" | "suspended" | "handoff";
export type VoiceLanguage = "ar" | "en" | "auto";
export type VoiceDialect = "hijazi" | "najdi" | "gulf" | "msa";
export type VoiceDocumentStatus = "processing" | "ready" | "failed";
export type VoiceHttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export type VoiceToolParamType = "string" | "number" | "boolean";
export type VoiceToolAuthType = "none" | "bearer" | "basic" | "api_key";
export type VoiceGrantError =
  | "revoked_key"
  | "domain_not_allowed"
  | "quota_exceeded"
  | "past_due"
  | "suspended"
  | "tenant_not_found"
  | "concurrency_limit"
  | "no_active_agent";
/** ISO 8601 UTC with Z. */
export type IsoDateTime = string;
/** SAR, 2 decimals, as string ("299.00"). */
export type Money = string;

// ── §7 GET /tenant ────────────────────────────────────────────────────────
export interface VoiceTenantLimits {
  max_call_seconds: number;
  max_concurrent_calls: number;
  max_documents: number;
  max_document_mb: number;
  max_storage_mb?: number;
  max_agents?: number;
  max_tools?: number;
  alert_calls?: boolean;
}
export interface VoiceApiKey {
  id: string;
  kind: VoiceKeyKind;
  /** 12-char prefix e.g. "pk_live_ab12cd34ef56" — the only part the console ever shows. */
  prefix: string;
  allowed_domains: string[];
  last_used_at: IsoDateTime | null;
  revoked_at: IsoDateTime | null;
}
export interface VoiceOnboarding {
  has_document: boolean;
  has_agent: boolean;
  has_key: boolean;
  first_call_at: IsoDateTime | null;
}
export interface VoiceScheduledDowngrade {
  plan: VoicePlan;
  from_plan: VoicePlan;
  effective_at: IsoDateTime;
  scheduled_at: IsoDateTime;
}
export interface VoiceTenant {
  tenant_id: string;
  id?: string;
  plan: VoicePlan;
  status: VoiceTenantStatus;
  suspension_source?: "billing" | "operational" | "admin" | null;
  period_start: IsoDateTime;
  period_end: IsoDateTime;
  minutes_included: number;
  minutes_used: number;
  minutes_left: number;
  overage_allowed: boolean;
  overage_minutes: number;
  scheduled_downgrade?: VoiceScheduledDowngrade | null;
  scheduled_downgrade_plan?: VoicePlan | null;
  scheduled_downgrade_boundary?: IsoDateTime | null;
  language_default: VoiceLanguage;
  timezone: string;
  retention_days: number;
  keys: VoiceApiKey[];
  limits: VoiceTenantLimits;
  onboarding: VoiceOnboarding;
}
// PUT /tenant
export interface VoiceTenantUpdate {
  language_default?: VoiceLanguage;
  timezone?: string;
  retention_days?: number;
  overage_allowed?: boolean;
}

// ── keys ──────────────────────────────────────────────────────────────────
export interface VoiceCreateKeyInput {
  kind: VoiceKeyKind;
  allowed_domains: string[];
}
/** POST /keys response — `key` is returned ONCE and must never enter a query cache. */
export interface VoiceCreatedKey {
  id: string;
  prefix: string;
  key: string;
  allowed_domains: string[];
}
export interface VoiceUpdateKeyInput {
  allowed_domains: string[];
}

// ── agents ────────────────────────────────────────────────────────────────
export interface VoiceCatalogVoice {
  voice_id: string;
  name: string;
  language: VoiceLanguage;
  dialect: VoiceDialect | null;
  gender: "male" | "female";
  preview_url: string | null;
}
export interface VoiceAgent {
  agent_id: string;
  id?: string;
  is_default: boolean;
  name: string;
  language: VoiceLanguage;
  dialect: VoiceDialect | null;
  voice_id: string;
  voice_id_en?: string | null;
  max_concurrent_calls?: number;
  no_answer_message?: string | null;
  outbound_greeting?: string | null;
  greeting: string;
  instructions: string;
  max_call_seconds: number;
  is_active: boolean;
  document_ids: string[];
  tool_ids: string[];
  created_at?: IsoDateTime;
  updated_at?: IsoDateTime;
}
/** GET /agents */
export interface VoiceAgentsList {
  agents: VoiceAgent[];
  voices: VoiceCatalogVoice[];
}
/** POST/PUT /agents — exact §7 field list. */
export interface VoiceAgentInput {
  name: string;
  language: VoiceLanguage;
  dialect: VoiceDialect | null;
  voice_id: string;
  voice_id_en?: string | null;
  max_concurrent_calls?: number;
  no_answer_message?: string | null;
  outbound_greeting?: string | null;
  greeting: string;
  instructions: string;
  max_call_seconds: number;
  is_default: boolean;
  is_active: boolean;
  document_ids: string[];
  tool_ids: string[];
}
/** POST /agents/{id}/test-token — same shape as the widget /token (§6). */
export interface VoiceCallToken {
  token: string;
  url: string;
  room: string; // vc_<tenant8>_<uuid12>
  max_seconds: number; // 120 for test
  language: VoiceLanguage;
}

export interface VoiceAgentTemplate {
  key: string;
  name: { ar: string; en: string };
  description: { ar: string; en: string };
  greeting: { ar: string; en: string };
  instructions: { ar: string; en: string };
}

// ── documents ─────────────────────────────────────────────────────────────
export interface VoiceDocument {
  id: string;
  filename: string;
  mime: string;
  bytes: number;
  chunks: number;
  status: VoiceDocumentStatus;
  agent_ids: string[];
  created_at: IsoDateTime;
  error?: string | null;
}
export interface VoiceSearchHit {
  document_id: string;
  filename: string;
  score: number;
  snippet: string;
}

// ── tools ─────────────────────────────────────────────────────────────────
export interface VoiceToolParam {
  name: string;
  type: VoiceToolParamType;
  required: boolean;
  description: string;
}
export type VoiceToolAuth =
  | { type: "none" }
  | { type: "bearer"; token: string } // masked "••••1234" on read
  | { type: "basic"; username: string; password: string } // password masked on read
  | { type: "api_key"; header: string; token: string }; // token masked on read

export interface VoiceTool {
  tool_id: string;
  id?: string;
  name: string;
  description: string;
  method: VoiceHttpMethod;
  url: string;
  /** Secret header values come back masked as "••••1234". */
  headers: Record<string, string>;
  params: VoiceToolParam[];
  auth: VoiceToolAuth;
  is_active: boolean;
  created_at?: IsoDateTime;
  updated_at?: IsoDateTime;
}
/** POST/PUT /tools — secret values are sent only when set/replaced; omitted = unchanged. */
export interface VoiceToolInput {
  name: string;
  description: string;
  method: VoiceHttpMethod;
  url: string;
  headers?: Record<string, string>;
  params: VoiceToolParam[];
  auth?: VoiceToolAuth;
  is_active: boolean;
}
export interface VoiceToolTestInput {
  sample_args: Record<string, string | number | boolean>;
}
export interface VoiceToolTestResult {
  status: number;
  latency_ms: number;
  body_preview: string;
}
export interface VoiceGenerateParamsInput {
  description: string;
}

// ── calls ─────────────────────────────────────────────────────────────────
export interface VoiceCallsQuery {
  from?: IsoDateTime;
  to?: IsoDateTime;
  agent_id?: string;
  outcome?: VoiceCallOutcome;
  needs_followup?: boolean;
  page?: number;
  per_page?: number;
}
export interface VoiceCallRow {
  id: string;
  agent_id: string;
  agent_name: string;
  source: VoiceCallSource;
  started_at: IsoDateTime;
  created_at?: IsoDateTime;
  seconds: number;
  outcome: VoiceCallOutcome;
  language_detected: VoiceLanguage | null;
  sentiment: number | null; // -1..1
  intent: string | null;
  needs_followup: boolean;
  handled_at: IsoDateTime | null;
  summary?: string | null;
  action_items?: string[];
  caller_ref?: string | null;
  assignee_id?: number | null;
}
export interface VoicePaginated<T> {
  items: T[];
  total: number;
  page: number;
  per_page: number;
  last_page: number;
}
export type VoiceTranscriptRole = "user" | "agent" | "tool";
export interface VoiceTranscriptTurn {
  t: number;
  role: VoiceTranscriptRole;
  text: string;
  redacted?: boolean;
}
export interface VoiceCallDetail extends VoiceCallRow {
  ended_at: IsoDateTime | null;
  summary: string | null;
  action_items: string[];
  tool_calls: number;
  errors: string[];
  caller_ref: string | null;
  transcript: {
    turns: VoiceTranscriptTurn[];
    language?: VoiceLanguage;
    /** Backend sets this when the transcript was not stored or has expired */
    unavailable?: boolean;
  } | null;
}
export interface VoiceCallUpdate {
  handled?: boolean;
  assignee_id?: number | null;
}

// ── usage ─────────────────────────────────────────────────────────────────
export type VoiceUsagePeriod = "current" | `${number}-${number}`; // "YYYY-MM"
export interface VoiceUsageDay {
  day: string;
  date?: string;
  calls: number;
  minutes: number;
} // day = "YYYY-MM-DD"
export interface VoiceUsage {
  period_start: IsoDateTime;
  period_end: IsoDateTime;
  minutes_included: number;
  minutes_used: number;
  overage_minutes: number;
  daily: VoiceUsageDay[];
  by_outcome: Partial<Record<VoiceCallOutcome, number>>;
  by_intent: Array<{ intent: string; count: number }>;
}

// ── widget / billing ──────────────────────────────────────────────────────
export interface VoiceWidgetSnippet {
  snippet: string;
  key_prefix: string;
  script_url: string;
  test_key?: string;
}
export interface VoiceUpgradeInput {
  plan: Exclude<VoicePlan, "trial">;
}
export interface VoiceUpgradeResult {
  payment_url: string;
  payment_link?: string;
  message?: string;
}
/** POST /checkout — first payment, due renewal or the scheduled lower plan once its boundary passed (§8). */
export interface VoiceCheckoutInput {
  plan: Exclude<VoicePlan, "trial">;
}
/** A dashboard user of the same client who can own a follow-up (PUT /calls/{id} {assignee_id}). */
export interface VoiceAssignee {
  id: number;
  name: string;
  email?: string;
}

// ── §7 connectors (Phase 2; shape to be pinned in CONTRACTS v1.1, gap G5) ─
export interface VoiceConnectorField {
  name: string;
  label: string;
  type: "text" | "secret" | "select";
  required: boolean;
  options?: Array<{ value: string; label: string }>;
}
export interface VoiceConnector {
  key: string;
  name: string;
  description: string;
  logo_url: string | null;
  category: "pos" | "calendar" | "messaging" | "crm" | "commerce";
  available?: boolean;
  unavailable_reason?: string | null;
  requires?: string[];
  fields: VoiceConnectorField[];
  tool_template: Omit<VoiceToolInput, "headers" | "auth">;
}

// ── widget snippet attributes (§6) ────────────────────────────────────────
export type WidgetPosition = "bottom-left" | "bottom-right";
export interface WidgetSnippetOptions {
  scriptUrl: string;
  key: string;
  agentId?: string;
  lang: VoiceLanguage;
  theme: string;
  position: WidgetPosition;
  title?: string;
  greeting?: string;
}

// ── API envelope (§7) ─────────────────────────────────────────────────────
export interface VoiceEnvelope<T> {
  status: boolean;
  message: string;
  data: T;
}

// ── Phase 2: Phone Numbers (§7 v1.1) ──────────────────────────────────────
export type VoiceNumberStatus = "active" | "pending" | "released";

export interface VoiceNumber {
  id: string;
  e164: string;
  country: string;
  agent_id?: string | null;
  agent_name?: string | null;
  status: VoiceNumberStatus;
  monthly_price: number;
  created_at: string;
}

export interface VoiceAvailableNumber {
  e164: string;
  country: string;
  monthly_price: number;
}

// ── Phase 2: Supervision & Live Monitor ───────────────────────────────────
export interface SuperviseTokenResponse {
  token: string;
  url: string;
  room: string;
  can_speak: boolean;
  expires_in?: number;
  room_name?: string;
  livekit_url?: string;
  participant?: "supervisor";
}

export interface LiveCallStartedEvent {
  call_id: string;
  agent_id: string;
  agent_name?: string;
  caller_number?: string;
  started_at: string;
  source: VoiceCallSource;
}

export interface LiveCallTranscriptEvent {
  call_id: string;
  turn: {
    t: number;
    role: "user" | "agent" | "supervisor";
    text: string;
  };
}

export interface LiveCallEndedEvent {
  call_id: string;
  outcome: VoiceCallOutcome;
  seconds: number;
  billable_minutes?: number;
  minutes_left?: number;
}

export interface LiveCallHandoffEvent {
  call_id: string;
  reason?: string;
  by?: string;
}

export type VoiceAgentState = "listening" | "thinking" | "speaking";

export interface LiveCallAgentStateEvent {
  call_id: string;
  agent_state: VoiceAgentState;
}

export interface LiveCallSnapshot {
  call_id: string;
  state: "listening" | "handoff_requested" | "handoff" | "ended" | null;
  agent_id?: string | null;
  source?: VoiceCallSource | null;
  started_at?: IsoDateTime | null;
  agent_state?: VoiceAgentState | null;
  outcome?: VoiceCallOutcome | null;
  handoff_reason?: string | null;
  supervisor_present?: boolean;
  turns?: Array<{ t: number; role: "user" | "agent" | "system"; text: string }>;
  live?: boolean;
}

// ── Phase 2: Outbound Calls ───────────────────────────────────────────────
export interface OutboundCallPayload {
  agent_id: string;
  to_e164: string;
  context?: Record<string, unknown> | string;
}

export interface OutboundCallResponse {
  request_id?: number;
  /** `null` when the backend did not return one — never synthesised client-side. */
  call_id: string | null;
  status?: "placed" | "answered" | "failed" | string;
}

// ── Admin Voice Operations ────────────────────────────────────────────────
export interface AdminVoiceHealth {
  outbox_state?: Record<string, unknown> | string;
  scheduler_flag?: boolean | string;
  runtime_status?: "healthy" | "degraded" | "down" | string;
  [key: string]: unknown;
}

export interface AdminVoiceTenantsQuery {
  status?: "active" | "suspended" | "past_due" | string;
  plan?: "starter" | "growth" | "scale" | string;
  keyword?: string;
  page?: number;
  per_page?: number;
}

export interface AdminVoiceTenantListItem {
  id: string;
  tenant_id: string;
  client_id?: number;
  client_name?: string;
  status: "active" | "suspended" | "past_due" | string;
  plan: "starter" | "growth" | "scale" | string;
  minutes_included?: number;
  minutes_used?: number;
  created_at?: string;
  [key: string]: unknown;
}

export interface AdminVoiceTenantsList {
  items: AdminVoiceTenantListItem[];
  total: number;
  page: number;
  last_page?: number;
}

export interface AdminVoiceTenantDetail {
  tenant_id: string;
  client_id?: number;
  client_name?: string;
  status: "active" | "suspended" | "past_due" | string;
  plan: "starter" | "growth" | "scale" | string;
  minutes_included?: number;
  minutes_used?: number;
  keys: Array<{ id: number; prefix: string; created_at?: string }>;
  agents: Array<unknown>;
  documents: Array<unknown>;
  recent_calls: Array<unknown>;
  support_checks?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface AdminVoiceTenantStatusPayload {
  status: "active" | "suspended";
  reason?: string;
}
