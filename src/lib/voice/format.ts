import type { VoiceCallOutcome } from "@/types/voice";

/**
 * Formats a duration in seconds into `m:ss` (e.g., 187 -> "3:07").
 */
export function formatCallDuration(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

/**
 * Calculates billable minutes based on CONTRACTS §5 rules:
 * billable_minutes = ceil(seconds / 60), min 1 for 'answered',
 * 0 for 'quota'/'suspended'/('error' under 5s).
 */
export function billableMinutes(seconds: number, outcome: VoiceCallOutcome = "answered"): number {
  if (seconds <= 0) return 0;
  if (outcome === "quota" || outcome === "suspended") return 0;
  if (outcome === "error" && seconds < 5) return 0;
  const mins = Math.ceil(seconds / 60);
  if (outcome === "answered") {
    return Math.max(1, mins);
  }
  return mins;
}

/**
 * Rgeeb-standard Intl locale for Voice screens.
 * Arabic uses Latin digits and the Gregorian calendar, like the rest of the dashboard
 * (`resolveDateLocale`). Plain "ar-SA" rendered Arabic-Indic digits and, in some browsers,
 * Hijri dates — so voice pages looked different from every other Rgeeb page.
 */
export function voiceLocale(langOrIsArabic?: string | boolean | null): string {
  const isAr =
    typeof langOrIsArabic === "boolean"
      ? langOrIsArabic
      : String(langOrIsArabic ?? "")
          .toLowerCase()
          .startsWith("ar");
  return isAr ? "ar-SA-u-ca-gregory-nu-latn" : "en-US";
}

/**
 * Formats minute count with locale formatting.
 */
export function formatMinutes(n: number, locale = "en"): string {
  if (isNaN(n)) return "0";
  return new Intl.NumberFormat(voiceLocale(locale)).format(n);
}

/**
 * Formats an ISO datetime string into client or tenant timezone.
 */
export function formatDateTime(iso: string, locale = "en", timeZone = "Asia/Riyadh"): string {
  if (!iso) return "—";
  try {
    const date = new Date(iso);
    if (isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat(voiceLocale(locale), {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone,
    }).format(date);
  } catch {
    return iso;
  }
}

/**
 * Formats byte sizes into readable KB / MB.
 */
export function formatBytes(bytes: number, locale = "en"): string {
  if (bytes <= 0 || isNaN(bytes)) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const val = parseFloat((bytes / Math.pow(k, i)).toFixed(1));
  const formattedVal = new Intl.NumberFormat(voiceLocale(locale), {
    maximumFractionDigits: 1,
  }).format(val);
  return `${formattedVal} ${sizes[i] ?? "B"}`;
}

/**
 * Formats Saudi and international E.164 phone numbers (e.g. +966501234567 -> +966 50 123 4567).
 */
export function formatPhoneNumber(phone: string): string {
  if (!phone) return "";
  const cleaned = phone.trim();
  // Saudi mobile format +9665XXXXXXXX
  if (cleaned.startsWith("+966") && cleaned.length === 13) {
    const prefix = cleaned.slice(0, 4); // +966
    const mobile = cleaned.slice(4, 6); // 5X
    const mid = cleaned.slice(6, 9); // XXX
    const last = cleaned.slice(9); // XXXX
    return `${prefix} ${mobile} ${mid} ${last}`;
  }
  return cleaned;
}

/* ── Calendar-day filter boundaries ──────────────────────────────────────────
 * Voice data is reported in the tenant timezone (Asia/Riyadh, UTC+3, no DST).
 * Converting a picked day with `toISOString()` shifted it into UTC using the
 * *browser* offset (e.g. "Jan 1" from Cairo became "2025-12-31T22:00:00.000Z"),
 * so the API received the previous day and the range lost its last hours.
 * These helpers keep the calendar day the user picked and pin it to Riyadh.
 */
const VOICE_TZ = "Asia/Riyadh";
const VOICE_TZ_OFFSET = "+03:00";

function calendarDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Start of the picked calendar day in Riyadh, e.g. `2026-01-01T00:00:00+03:00`. */
export function voiceDayStart(date: Date): string {
  return `${calendarDay(date)}T00:00:00${VOICE_TZ_OFFSET}`;
}

/** End of the picked calendar day in Riyadh, e.g. `2026-11-08T23:59:59+03:00`. */
export function voiceDayEnd(date: Date): string {
  return `${calendarDay(date)}T23:59:59${VOICE_TZ_OFFSET}`;
}

/**
 * Turns a `from` / `to` filter value back into a local Date on the same calendar day,
 * so the date picker shows exactly what was picked (also handles old UTC `...Z` URLs).
 */
export function voiceBoundaryToDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const plainDay = /^(\d{4})-(\d{2})-(\d{2})(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?\+03:00)?$/.exec(
    value,
  );
  let ymd: string | null = plainDay ? value.slice(0, 10) : null;
  if (!ymd) {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return null;
    // Legacy UTC values: read the calendar day in the tenant timezone.
    ymd = new Intl.DateTimeFormat("en-CA", {
      timeZone: VOICE_TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(parsed);
  }
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
}
