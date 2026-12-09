import { api } from "@/lib/api";
import { endpoints } from "@/lib/endpoints";

// ── Cloned Voices (Scale plan, max 3) ─────────────────────────────────────────

export type ClonedVoiceStatus = "active" | "pending_verification" | "deleting" | "delete_failed";

export interface ClonedVoice {
  voice_id: string;
  name: string;
  status?: ClonedVoiceStatus;
  requires_verification?: boolean;
  created_at?: string | null;
}

export interface ClonedVoicesResponse {
  voices: ClonedVoice[];
  used: number;
  limit: number;
  can_clone: boolean;
}

export interface VoiceConsentResponse {
  version: string;
  text: {
    en: string;
    ar: string;
  };
}

export async function fetchClonedVoices(): Promise<ClonedVoicesResponse> {
  const res = await api.get<{ data: ClonedVoicesResponse }>(endpoints.voice.voices);
  return res.data ?? { voices: [], used: 0, limit: 0, can_clone: false };
}

export async function fetchVoiceConsent(): Promise<VoiceConsentResponse> {
  const res = await api.get<{ data: VoiceConsentResponse }>(endpoints.voice.voicesConsent);
  return res.data ?? { version: "", text: { en: "", ar: "" } };
}

export async function createClonedVoice(formData: FormData): Promise<ClonedVoice> {
  const res = await api.post<{ data: ClonedVoice }>(endpoints.voice.voices, formData, {
    timeoutMs: 120_000,
  });
  return res.data;
}

export async function deleteClonedVoice(voiceId: string): Promise<void> {
  await api.delete(endpoints.voice.voice(voiceId));
}

// ── Own Phone Number (Inbound SIP, Growth/Scale) ──────────────────────────────

export interface AddOwnNumberPayload {
  e164: string;
  allowed_addresses?: string[];
  require_credentials?: boolean;
}

export interface OwnNumberSipCredentials {
  origination_uri?: string | null;
  auth_username?: string | null;
  auth_password?: string | null;
  allowed_addresses?: string[];
}

export interface AddOwnNumberResult {
  id: number;
  e164: string;
  country?: string;
  agent_id?: string | null;
  own_number?: boolean;
  sip?: OwnNumberSipCredentials | null;
}

export async function addOwnPhoneNumber(payload: AddOwnNumberPayload): Promise<AddOwnNumberResult> {
  const res = await api.post<{ data: AddOwnNumberResult }>(endpoints.voice.phoneNumbers, payload);
  return res.data;
}

export async function assignPhoneNumberAgent(id: number | string, agentId: string | null): Promise<void> {
  await api.put(endpoints.voice.phoneNumber(id), { agent_id: agentId });
}

// ── Zoho OAuth & Per-Agent Zoho ───────────────────────────────────────────────

/** Exact data center codes accepted by POST /api/customer/voice/zoho/connect. */
export type ZohoDataCenter = "sa" | "com" | "eu" | "in" | "au" | "jp";

export interface ZohoConnectionStatus {
  connected: boolean;
  data_center?: string | null;
  desk_ready?: boolean;
  org_id?: string | null;
  department_id?: string | null;
}

export type ZohoModuleKey =
  | "zoho_crm_lead"
  | "zoho_crm_lookup"
  | "zoho_desk_ticket"
  | "zoho_desk_lookup";

export interface AgentZohoModule {
  key: ZohoModuleKey;
  description: string;
  tool_id?: string;
}

export interface AgentZohoConfig {
  enabled: boolean;
  modules: AgentZohoModule[];
}

export async function fetchZohoStatus(): Promise<ZohoConnectionStatus> {
  const res = await api.get<{ data: ZohoConnectionStatus }>(endpoints.voice.zoho);
  return res.data ?? { connected: false, desk_ready: false };
}

export async function connectZoho(dataCenter: ZohoDataCenter): Promise<{ authorization_url: string }> {
  const res = await api.post<{ data: { authorization_url: string } }>(
    endpoints.voice.zohoConnect,
    { data_center: dataCenter },
  );
  return res.data;
}

export async function disconnectZoho(): Promise<void> {
  await api.delete(endpoints.voice.zoho);
}

export async function fetchAgentZoho(agentId: string): Promise<AgentZohoConfig> {
  const res = await api.get<{ data: AgentZohoConfig }>(endpoints.voice.agentZoho(agentId));
  return res.data ?? { enabled: false, modules: [] };
}

export async function updateAgentZoho(
  agentId: string,
  payload: { enabled: boolean; modules?: Array<{ key: ZohoModuleKey; description: string }> },
): Promise<AgentZohoConfig> {
  const res = await api.put<{ data: AgentZohoConfig }>(endpoints.voice.agentZoho(agentId), payload);
  return res.data;
}
