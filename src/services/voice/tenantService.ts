import { api } from "@/lib/api";
import { endpoints } from "@/lib/endpoints";
import { bool, id, num, pickObject, str } from "@/lib/raw-response";
import type {
  VoiceApiKey,
  VoiceCallOutcome,
  VoiceCheckoutInput,
  VoiceCreatedKey,
  VoiceCreateKeyInput,
  VoiceLanguage,
  VoicePlan,
  VoiceTenant,
  VoiceTenantStatus,
  VoiceTenantUpdate,
  VoiceUpdateKeyInput,
  VoiceUpgradeInput,
  VoiceUpgradeResult,
  VoiceUsage,
  VoiceUsagePeriod,
  VoiceWidgetSnippet,
} from "@/types/voice";
import { assertSuccess, envelopeStatus } from "./errors";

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

export async function scheduleVoiceDowngrade(
  plan: VoicePlan,
): Promise<{ status: boolean; message?: string }> {
  const res = await api.post<unknown>(endpoints.voice.downgrade, { plan });
  return envelopeStatus(res);
}

export async function cancelVoiceDowngrade(): Promise<{ status: boolean; message?: string }> {
  const res = await api.delete<unknown>(endpoints.voice.downgrade);
  return envelopeStatus(res);
}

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
