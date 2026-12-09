import { api } from "@/lib/api";
import { endpoints } from "@/lib/endpoints";
import { bool, num, pickArray, pickObject, str } from "@/lib/raw-response";
import type {
  VoiceAgent,
  VoiceAgentInput,
  VoiceAgentsList,
  VoiceAgentTemplate,
  VoiceCallToken,
  VoiceCatalogVoice,
  VoiceDialect,
  VoiceLanguage,
} from "@/types/voice";
import { liveUrlMissingError } from "./errors";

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

function parseLocalizedText(raw: unknown): { ar: string; en: string } {
  if (typeof raw === "string") {
    return { ar: raw, en: raw };
  }
  const o = pickObject(raw);
  const ar = str(o, "ar") ?? "";
  const en = str(o, "en") ?? "";
  return { ar: ar || en, en: en || ar };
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
