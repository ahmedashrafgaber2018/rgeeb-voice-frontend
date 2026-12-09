import { api } from "@/lib/api";
import { endpoints } from "@/lib/endpoints";

// ── Cloned Voices (Scale plan, max 3) ─────────────────────────────────────────

export interface ClonedVoice {
  voice_id: string;
  name: string;
  language?: string | null;
  gender?: string | null;
  description?: string | null;
  created_at?: string | null;
}

export interface ClonedVoicesResponse {
  voices: ClonedVoice[];
  limit: number;
  count: number;
  can_clone: boolean;
}

export interface VoiceConsentResponse {
  text?: string;
  text_ar?: string;
  text_en?: string;
}

export async function fetchClonedVoices(): Promise<ClonedVoicesResponse> {
  const res = await api.get<{ data: ClonedVoicesResponse }>(endpoints.voice.voices);
  return res.data ?? { voices: [], limit: 0, count: 0, can_clone: false };
}

export async function fetchVoiceConsent(): Promise<VoiceConsentResponse> {
  const res = await api.get<{ data: VoiceConsentResponse }>(endpoints.voice.voicesConsent);
  return res.data ?? {};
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
  agent_id?: string | null;
  allowed_addresses?: string[];
  require_credentials?: boolean;
}

export interface OwnNumberSipCredentials {
  origination_uri?: string | null;
  auth_username?: string | null;
  auth_password?: string | null;
}

export interface AddOwnNumberResult {
  id: number | string;
  e164: string;
  own_number?: boolean;
  sip?: OwnNumberSipCredentials | null;
}

export async function addOwnPhoneNumber(payload: AddOwnNumberPayload): Promise<AddOwnNumberResult> {
  const res = await api.post<{ data: AddOwnNumberResult }>(endpoints.voice.phoneNumbers, payload);
  return res.data;
}

// ── Zoho OAuth & Per-Agent Zoho ───────────────────────────────────────────────

export type ZohoDataCenter = "com" | "eu" | "in" | "com.au" | "jp" | "sa";

export interface ZohoConnectionStatus {
  connected: boolean;
  data_center?: string | null;
  account_email?: string | null;
  connected_at?: string | null;
  scopes?: string[];
}

export interface AgentZohoConfig {
  enabled: boolean;
  crm_enabled?: boolean;
  crm_description?: string | null;
  desk_enabled?: boolean;
  desk_description?: string | null;
}

export async function fetchZohoStatus(): Promise<ZohoConnectionStatus> {
  const res = await api.get<{ data: ZohoConnectionStatus }>(endpoints.voice.zoho);
  return res.data ?? { connected: false };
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
  return res.data ?? { enabled: false };
}

export async function updateAgentZoho(
  agentId: string,
  payload: AgentZohoConfig,
): Promise<AgentZohoConfig> {
  const res = await api.put<{ data: AgentZohoConfig }>(endpoints.voice.agentZoho(agentId), payload);
  return res.data;
}
