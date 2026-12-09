/**
 * Pure helpers for Shop Advisor (no React, no network) — slug rules, currency decimals, string-only
 * price validation, option-name normalisation and error classification. Unit-tested in
 * `__tests__/lib/voice/shopAdvisor.test.ts`.
 */
import { voiceDayEnd, voiceDayStart } from "@/lib/voice/format";

// ── Slug ────────────────────────────────────────────────────────────────────

export const SHOP_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SHOP_SLUG_MIN = 3;
export const SHOP_SLUG_MAX = 63;

/** Rejected by the server as an invalid slug (backend §5). */
export const SHOP_RESERVED_SLUGS: ReadonlySet<string> = new Set([
  "about",
  "account",
  "admin",
  "api",
  "app",
  "assets",
  "auth",
  "billing",
  "contact",
  "dashboard",
  "demo",
  "docs",
  "grant",
  "help",
  "home",
  "login",
  "logout",
  "new",
  "privacy",
  "public",
  "register",
  "rgeeb",
  "rqeeb",
  "settings",
  "shop",
  "signup",
  "static",
  "status",
  "support",
  "terms",
  "test",
  "voice",
  "www",
  // Static marketing routes under /voice/* on this frontend — a slug here would be shadowed by the page.
  "pricing",
  "verify",
  "checkout",
]);

export type ShopSlugError = "required" | "length" | "format" | "reserved";

export function validateShopSlug(slug: string): ShopSlugError | null {
  const s = slug.trim();
  if (!s) return "required";
  if (s.length < SHOP_SLUG_MIN || s.length > SHOP_SLUG_MAX) return "length";
  if (!SHOP_SLUG_RE.test(s)) return "format";
  if (SHOP_RESERVED_SLUGS.has(s)) return "reserved";
  return null;
}

/** Best-effort slug from a (Latin) name: lowercase, dashes, ASCII only. Arabic-only names give "". */
export function suggestShopSlug(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SHOP_SLUG_MAX)
    .replace(/-+$/g, "");
}

// ── Currency ────────────────────────────────────────────────────────────────

const THREE_DECIMALS = new Set(["BHD", "IQD", "JOD", "KWD", "LYD", "OMR", "TND"]);
const ZERO_DECIMALS = new Set([
  "BIF",
  "CLP",
  "DJF",
  "GNF",
  "ISK",
  "JPY",
  "KMF",
  "KRW",
  "PYG",
  "RWF",
  "UGX",
  "UYI",
  "VND",
  "VUV",
  "XAF",
  "XOF",
  "XPF",
]);

/** Decimal places the server accepts and echoes for a currency (backend §6). */
export function currencyDecimals(code: string | null | undefined): number {
  const c = (code ?? "").trim().toUpperCase();
  if (THREE_DECIMALS.has(c)) return 3;
  if (ZERO_DECIMALS.has(c)) return 0;
  return 2;
}

/** Common picks first; any other active ISO 4217 code can still be typed. */
export const SHOP_COMMON_CURRENCIES = [
  "SAR",
  "AED",
  "KWD",
  "QAR",
  "BHD",
  "OMR",
  "EGP",
  "JOD",
  "USD",
  "EUR",
] as const;

export const SHOP_CURRENCY_RE = /^[A-Z]{3}$/;

// ── Price (string-only, never a JS number) ─────────────────────────────────

export type ShopPriceError = "required" | "invalid" | "positive" | "decimals" | "max";

const PRICE_RE = /^(\d+)(?:\.(\d+))?$/;
/** Server max is 999999999.999 → at most 9 integer digits. */
const MAX_INTEGER_DIGITS = 9;

/** Arabic-Indic / Persian digits and the Arabic decimal separator → ASCII. */
export function toAsciiDigits(value: string): string {
  return value
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\u066b/g, ".")
    .replace(/,/g, "");
}

export function validateShopPrice(raw: string, decimals: number): ShopPriceError | null {
  const value = toAsciiDigits(raw.trim());
  if (!value) return "required";
  const m = PRICE_RE.exec(value);
  if (!m) return "invalid";
  const intPart = m[1].replace(/^0+(?=\d)/, "");
  const fraction = (m[2] ?? "").replace(/0+$/, "");
  if (/^0*$/.test(intPart) && fraction === "") return "positive";
  if (fraction.length > decimals) return "decimals";
  if (intPart.length > MAX_INTEGER_DIGITS) return "max";
  return null;
}

/**
 * The numeric string to send: ASCII digits, no leading zeros, trailing fraction zeros trimmed down to the
 * currency's places (so "15.500" stays valid for a 2-decimal currency as "15.5").
 * Call only after `validateShopPrice` returned null.
 */
export function normalizeShopPrice(raw: string): string {
  const value = toAsciiDigits(raw.trim());
  const m = PRICE_RE.exec(value);
  if (!m) return value;
  const intPart = m[1].replace(/^0+(?=\d)/, "");
  const fraction = (m[2] ?? "").replace(/0+$/, "");
  return fraction ? `${intPart}.${fraction}` : intPart;
}

/** Display string for a price the API returned (already formatted for the currency). */
export function formatShopPrice(price: string | null | undefined, currency: string): string {
  if (!price) return "—";
  return `${price} ${currency}`;
}

// ── Options / URLs ──────────────────────────────────────────────────────────

/** Same uniqueness rule as the server: trim, collapse spaces, case-insensitive. */
export function normalizeOptionName(name: string | null | undefined): string {
  return (name ?? "").trim().replace(/\s+/g, " ").toLowerCase();
}

/** Indices of options whose normalised name repeats an earlier one (the empty name counts too). */
export function duplicateOptionIndexes(names: Array<string | null | undefined>): number[] {
  const seen = new Set<string>();
  const dupes: number[] = [];
  names.forEach((n, i) => {
    const key = normalizeOptionName(n);
    if (seen.has(key)) dupes.push(i);
    else seen.add(key);
  });
  return dupes;
}

/** Indices of options whose (trimmed, non-empty) SKU repeats an earlier one, case-sensitively. */
export function duplicateSkuIndexes(skus: Array<string | null | undefined>): number[] {
  const seen = new Set<string>();
  const dupes: number[] = [];
  skus.forEach((s, i) => {
    const key = (s ?? "").trim();
    if (!key) return;
    if (seen.has(key)) dupes.push(i);
    else seen.add(key);
  });
  return dupes;
}

function parseUrl(value: string): URL | null {
  try {
    return new URL(value.trim());
  } catch {
    return null;
  }
}

/** Product page URL: http or https (fragment kept — `#item-25` and `#item-40` are two products). */
export function isValidProductUrl(value: string): boolean {
  const u = parseUrl(value);
  return Boolean(u && (u.protocol === "http:" || u.protocol === "https:") && u.hostname);
}

/** Image URL: https only. */
export function isValidImageUrl(value: string): boolean {
  const u = parseUrl(value);
  return Boolean(u && u.protocol === "https:" && u.hostname);
}

/** The single-price product shape: exactly one option whose name is empty. */
export function isSinglePriceProduct(options: Array<{ option_name: string }>): boolean {
  return options.length === 1 && options[0].option_name.trim() === "";
}

export const SHOP_MAX_OPTIONS = 20;
export const SHOP_IMPORT_MAX_BYTES = 2 * 1024 * 1024;

// ── Errors ──────────────────────────────────────────────────────────────────

/** HTTP status of an ApiError-like value (0 when unknown / network). */
export function shopErrorStatus(err: unknown): number {
  const e = err as { status?: unknown; response?: { status?: unknown } } | null;
  const s = e?.status ?? e?.response?.status;
  return typeof s === "number" ? s : 0;
}

export function isShopNotFound(err: unknown): boolean {
  return shopErrorStatus(err) === 404;
}

/** The server `message`, shown as-is (it already follows Accept-Language). */
export function shopErrorMessage(err: unknown, fallback: string): string {
  const e = err as { body?: unknown; message?: unknown } | null;
  const body = e?.body as { message?: unknown } | undefined;
  if (body && typeof body.message === "string" && body.message.trim()) return body.message.trim();
  if (typeof e?.message === "string" && e.message.trim()) return e.message.trim();
  return fallback;
}

/** The import summary the server attaches to a failed confirm (`400`, summary in `data`). */
export function importSummaryFromError(err: unknown): unknown | null {
  const body = (err as { body?: unknown } | null)?.body as { data?: unknown } | undefined;
  return body && body.data && typeof body.data === "object" ? body.data : null;
}

// ── Analytics range ─────────────────────────────────────────────────────────

export const SHOP_ANALYTICS_MAX_DAYS = 92;

/**
 * Range ending today covering `days` calendar days, as Riyadh day boundaries — the same `from` / `to`
 * shape the calls list sends (`2026-11-01T00:00:00+03:00` … `2026-11-11T23:59:59+03:00`).
 */
export function shopAnalyticsRange(
  days: number,
  now: Date = new Date(),
): { from: string; to: string } {
  const span = Math.min(Math.max(1, Math.floor(days)), SHOP_ANALYTICS_MAX_DAYS);
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (span - 1));
  return { from: voiceDayStart(from), to: voiceDayEnd(now) };
}

/** Share of `part` in `whole` as a whole percentage (0 when `whole` is 0). */
export function ratePct(part: number, whole: number): number {
  if (!whole || whole <= 0) return 0;
  return Math.round((part / whole) * 100);
}
