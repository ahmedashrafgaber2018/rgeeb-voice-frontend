export type Lang = "ar" | "en";

export type Phase =
  | { kind: "loading" }
  | { kind: "unavailable" }
  | { kind: "ready" }
  | { kind: "starting" }
  | { kind: "in_call" }
  | { kind: "ended" }
  | { kind: "error"; message: string; retryAt: number | null; retryable: boolean };

export function browserLang(): Lang {
  if (typeof navigator === "undefined") return "ar";
  return (navigator.language || "ar").toLowerCase().startsWith("en") ? "en" : "ar";
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

export function isSafeWebUrl(url?: string | null): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
