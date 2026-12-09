import { ApiError } from "@/lib/api";
import type { VoiceGrantError } from "@/types/voice";

/** A token response without the LiveKit `url` is a backend misconfiguration — never guess a host. */
export const VOICE_LIVE_URL_MISSING = "voice_live_url_missing";

export function liveUrlMissingError(): ApiError {
  return new ApiError(0, VOICE_LIVE_URL_MISSING, { message: VOICE_LIVE_URL_MISSING });
}

export function assertSuccess(raw: unknown): void {
  if (raw && typeof raw === "object") {
    const d = raw as Record<string, unknown>;
    if (d.status === false && d.message) {
      throw new Error(String(d.message));
    }
  }
}

/** `{status, message}` of the standard envelope (the top level, not `data`); absent = success. */
export function envelopeStatus(res: unknown): { status: boolean; message?: string } {
  const top = res && typeof res === "object" ? (res as Record<string, unknown>) : {};
  return {
    status: typeof top.status === "boolean" ? top.status : true,
    message: typeof top.message === "string" ? top.message : undefined,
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
