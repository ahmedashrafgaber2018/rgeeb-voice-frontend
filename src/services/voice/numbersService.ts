import { api } from "@/lib/api";
import { endpoints } from "@/lib/endpoints";
import { id, num, pickArray, pickObject, str } from "@/lib/raw-response";
import type { VoiceAvailableNumber, VoiceNumber } from "@/types/voice";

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
