/**
 * Rqeeb Voice feature flags (FRONTEND_TECH_PLAN P1.12 / P2.10).
 *
 * Every flag is ON unless its `NEXT_PUBLIC_FEATURE_VOICE_*` env is exactly "0", so a section
 * can ship dark in one environment without code changes. `numbersBuy` is the exception: the
 * carrier purchase/release API does not exist yet, so it is OFF unless the env is exactly "1".
 *
 * NEXT_PUBLIC_* values are inlined at build time, which is why each flag reads its own
 * `process.env.NEXT_PUBLIC_…` literal instead of a computed key.
 */
export type VoiceFeature =
  "voice" | "live" | "inbox" | "numbers" | "numbersBuy" | "connectors" | "public";

function readFlag(raw: string | undefined, defaultOn: boolean): boolean {
  const value = (raw ?? "").trim();
  if (value === "") return defaultOn;
  if (defaultOn) return value !== "0";
  return value === "1";
}

export function voiceFeature(name: VoiceFeature): boolean {
  switch (name) {
    case "voice":
      return readFlag(process.env.NEXT_PUBLIC_FEATURE_VOICE, true);
    case "live":
      return readFlag(process.env.NEXT_PUBLIC_FEATURE_VOICE_LIVE, true);
    case "inbox":
      return readFlag(process.env.NEXT_PUBLIC_FEATURE_VOICE_INBOX, true);
    case "numbers":
      return readFlag(process.env.NEXT_PUBLIC_FEATURE_VOICE_NUMBERS, true);
    case "numbersBuy":
      return readFlag(process.env.NEXT_PUBLIC_FEATURE_VOICE_NUMBERS_BUY, false);
    case "connectors":
      return readFlag(process.env.NEXT_PUBLIC_FEATURE_VOICE_CONNECTORS, true);
    case "public":
      return readFlag(process.env.NEXT_PUBLIC_FEATURE_VOICE_PUBLIC, true);
    default:
      return true;
  }
}

/** Voice console routes that a flag can hide (sub-nav, sidebar children, pages). */
const ROUTE_FLAGS: Array<[prefix: string, flag: VoiceFeature]> = [
  ["/dashboard/live", "live"],
  ["/dashboard/inbox", "inbox"],
  ["/dashboard/numbers", "numbers"],
  ["/dashboard/connectors", "connectors"],
];

export function voiceRouteEnabled(href: string): boolean {
  for (const [prefix, flag] of ROUTE_FLAGS) {
    if (href === prefix || href.startsWith(`${prefix}/`)) return voiceFeature(flag);
  }
  return true;
}

/** `items.filter(...)` helper for nav lists whose entries carry an `href`. */
export function filterVoiceNav<T extends { href: string }>(items: T[]): T[] {
  return items.filter((item) => voiceRouteEnabled(item.href));
}

/** Allowed destination prefixes for outbound calls (`NEXT_PUBLIC_VOICE_OUTBOUND_PREFIXES`, csv). */
export function voiceOutboundPrefixes(): string[] {
  const raw = (process.env.NEXT_PUBLIC_VOICE_OUTBOUND_PREFIXES ?? "").trim();
  const list = raw
    .split(",")
    .map((p) => p.trim())
    .filter((p) => /^\+\d{1,4}$/.test(p));
  return list.length ? list : ["+966"];
}
