/**
 * Shop Advisor API — console (`/api/customer/voice/shop-advisor/**`) and hosted page
 * (`/api/public/voice/shop-advisor/**`).
 *
 * Prices stay strings end-to-end (see `@/types/shopAdvisor`). Every console request sends
 * `Accept-Language` so the server `message` can be shown as-is.
 *
 * The public half deliberately uses plain `fetch` (no auth token, no 401 redirect, no automatic 429
 * retry — the grant limit is 5/min, the page must wait `Retry-After` instead of hammering it).
 */
import i18next from "i18next";
import { api, ApiError, API_BASE_URL, getAuthToken } from "@/lib/api";
import { endpoints } from "@/lib/endpoints";
import { pickObject, type RawObject } from "@/lib/raw-response";
import type {
  PublicShopAdvisor,
  PublicShopGrant,
  PublicShopSession,
  ShopAdvisor,
  ShopAdvisorCreateInput,
  ShopAdvisorUpdateInput,
  ShopAnalytics,
  ShopAnalyticsCounts,
  ShopAnalyticsProduct,
  ShopAnalyticsQuery,
  ShopCatalog,
  ShopImportSummary,
  ShopOption,
  ShopOptionInput,
  ShopPagination,
  ShopProduct,
  ShopProductCreateInput,
  ShopProductsPage,
  ShopProductsQuery,
  ShopProductUpdateInput,
} from "@/types/shopAdvisor";
import type { VoiceDialect, VoiceLanguage } from "@/types/voice";
import { parseShowcase, type PublicShopShowcase } from "@/lib/voice/shopShowcase";

// ── raw readers (no number coercion for prices) ────────────────────────────

function s(o: RawObject, key: string): string | null {
  const v = o[key];
  if (typeof v === "string") return v;
  if (typeof v === "number") return String(v);
  return null;
}

function n(o: RawObject, key: string, fallback = 0): number {
  const v = o[key];
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v))) return Number(v);
  return fallback;
}

function b(o: RawObject, key: string, fallback = false): boolean {
  const v = o[key];
  if (typeof v === "boolean") return v;
  if (v === 1 || v === "1") return true;
  if (v === 0 || v === "0") return false;
  return fallback;
}

/** Price as the server formatted it. A number (should not happen) is stringified, never re-rounded. */
function price(o: RawObject, key: string): string | null {
  const v = o[key];
  if (typeof v === "string") return v;
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return null;
}

function langHeaders(): Record<string, string> {
  const lang = (i18next.language || "ar").toLowerCase().startsWith("en") ? "en" : "ar";
  return { "Accept-Language": lang };
}

const opts = () => ({ headers: langHeaders() });

// ── mappers ─────────────────────────────────────────────────────────────────

export function mapShopAdvisor(raw: unknown): ShopAdvisor {
  const d = pickObject(raw);
  return {
    id: s(d, "id") ?? "",
    slug: s(d, "slug") ?? "",
    hosted_url: s(d, "hosted_url") ?? "",
    name: s(d, "name") ?? "",
    language: (s(d, "language") ?? "ar") as VoiceLanguage,
    dialect: (s(d, "dialect") as VoiceDialect | null) ?? null,
    voice_id: s(d, "voice_id") ?? "",
    voice_id_en: s(d, "voice_id_en"),
    greeting: s(d, "greeting"),
    instructions: s(d, "instructions"),
    max_call_seconds: n(d, "max_call_seconds", 300),
    is_active: b(d, "is_active", true),
    currency: s(d, "currency") ?? "SAR",
    created_at: s(d, "created_at"),
    updated_at: s(d, "updated_at"),
  };
}

export function mapShopCatalog(raw: unknown): ShopCatalog {
  const d = pickObject(raw);
  return {
    currency: s(d, "currency") ?? "SAR",
    product_count: n(d, "product_count"),
    product_limit: n(d, "product_limit", 50),
  };
}

export function mapShopOption(raw: unknown): ShopOption {
  const d = pickObject(raw);
  return {
    id: n(d, "id"),
    option_name: s(d, "option_name") ?? "",
    price: price(d, "price") ?? "",
    sku: s(d, "sku"),
  };
}

export function mapShopProduct(raw: unknown): ShopProduct {
  const d = pickObject(raw);
  const options = Array.isArray(d.options) ? (d.options as unknown[]).map(mapShopOption) : [];
  return {
    id: n(d, "id"),
    title: s(d, "title") ?? "",
    url: s(d, "url") ?? "",
    description: s(d, "description"),
    image_url: s(d, "image_url"),
    category: s(d, "category"),
    price_from: price(d, "price_from"),
    options,
    created_at: s(d, "created_at"),
    updated_at: s(d, "updated_at"),
  };
}

function mapPagination(raw: unknown, fallbackCount: number): ShopPagination {
  const p = (raw && typeof raw === "object" ? raw : {}) as RawObject;
  const per_page = n(p, "per_page", 25);
  const total = n(p, "total", fallbackCount);
  return {
    total,
    count: n(p, "count", fallbackCount),
    per_page,
    current_page: n(p, "current_page", 1),
    total_pages: n(p, "total_pages", Math.max(1, Math.ceil(total / Math.max(1, per_page)))),
  };
}

export function mapShopImportSummary(raw: unknown): ShopImportSummary {
  const d = pickObject(raw);
  const errors = Array.isArray(d.errors)
    ? (d.errors as unknown[]).map((e) => {
        const o = (e && typeof e === "object" ? e : {}) as RawObject;
        return { row: n(o, "row"), message: s(o, "message") ?? "" };
      })
    : [];
  return {
    new_products: n(d, "new_products"),
    updated_products: n(d, "updated_products"),
    unchanged_products: n(d, "unchanged_products"),
    new_options: n(d, "new_options"),
    updated_options: n(d, "updated_options"),
    unchanged_options: n(d, "unchanged_options"),
    errors,
  };
}

function mapCounts(raw: unknown): ShopAnalyticsCounts {
  const o = (raw && typeof raw === "object" ? raw : {}) as RawObject;
  return {
    product_shown: n(o, "product_shown"),
    product_focused: n(o, "product_focused"),
    product_opened: n(o, "product_opened"),
  };
}

export function mapShopAnalytics(raw: unknown): ShopAnalytics {
  const d = pickObject(raw);
  const products: ShopAnalyticsProduct[] = Array.isArray(d.products)
    ? (d.products as unknown[]).map((p) => {
        const o = (p && typeof p === "object" ? p : {}) as RawObject;
        const pid = o.product_id;
        return {
          ...mapCounts(o),
          product_id: typeof pid === "number" ? pid : pid == null ? null : n(o, "product_id"),
          title: s(o, "title") ?? "",
          deleted: b(o, "deleted"),
        };
      })
    : [];
  return {
    from: s(d, "from") ?? "",
    to: s(d, "to") ?? "",
    totals: mapCounts(d.totals),
    products,
  };
}

// ── console: advisor ────────────────────────────────────────────────────────

/** `404 "Shop Advisor not found"` is the empty state — callers check `isShopNotFound(err)`. */
export async function fetchShopAdvisor(): Promise<ShopAdvisor> {
  return mapShopAdvisor(await api.get<unknown>(endpoints.voice.shopAdvisor, opts()));
}

export async function createShopAdvisor(input: ShopAdvisorCreateInput): Promise<ShopAdvisor> {
  return mapShopAdvisor(await api.post<unknown>(endpoints.voice.shopAdvisor, input, opts()));
}

export async function updateShopAdvisor(input: ShopAdvisorUpdateInput): Promise<ShopAdvisor> {
  return mapShopAdvisor(await api.put<unknown>(endpoints.voice.shopAdvisor, input, opts()));
}

export async function deleteShopAdvisor(): Promise<void> {
  await api.delete<unknown>(endpoints.voice.shopAdvisor, opts());
}

// ── console: catalog ────────────────────────────────────────────────────────

export async function fetchShopCatalog(): Promise<ShopCatalog> {
  return mapShopCatalog(await api.get<unknown>(endpoints.voice.shopCatalog, opts()));
}

export async function updateShopCatalogCurrency(currency: string): Promise<ShopCatalog> {
  return mapShopCatalog(
    await api.put<unknown>(
      endpoints.voice.shopCatalog,
      { currency: currency.toUpperCase() },
      opts(),
    ),
  );
}

// ── console: products & options ─────────────────────────────────────────────

export async function fetchShopProducts(query: ShopProductsQuery = {}): Promise<ShopProductsPage> {
  const per_page = query.per_page ? Math.min(Math.max(1, query.per_page), 100) : undefined;
  const raw = await api.get<unknown>(endpoints.voice.shopProducts, {
    ...opts(),
    query: {
      page: query.page,
      per_page,
      category: query.category?.trim() || undefined,
      search: query.search?.trim() || undefined,
    },
  });
  const d = pickObject(raw);
  const list = Array.isArray(d.data) ? (d.data as unknown[]) : [];
  const items = list.map(mapShopProduct);
  return { items, pagination: mapPagination(d.pagination, items.length) };
}

export async function fetchShopProduct(id: number): Promise<ShopProduct> {
  return mapShopProduct(await api.get<unknown>(endpoints.voice.shopProduct(id), opts()));
}

export async function createShopProduct(input: ShopProductCreateInput): Promise<ShopProduct> {
  return mapShopProduct(await api.post<unknown>(endpoints.voice.shopProducts, input, opts()));
}

export async function updateShopProduct(
  id: number,
  input: ShopProductUpdateInput,
): Promise<ShopProduct> {
  return mapShopProduct(await api.put<unknown>(endpoints.voice.shopProduct(id), input, opts()));
}

export async function deleteShopProduct(id: number): Promise<void> {
  await api.delete<unknown>(endpoints.voice.shopProduct(id), opts());
}

export async function createShopOption(
  productId: number,
  input: ShopOptionInput,
): Promise<ShopOption> {
  return mapShopOption(
    await api.post<unknown>(endpoints.voice.shopOptions(productId), input, opts()),
  );
}

export async function updateShopOption(
  productId: number,
  optionId: number,
  input: Partial<ShopOptionInput>,
): Promise<ShopOption> {
  return mapShopOption(
    await api.put<unknown>(endpoints.voice.shopOption(productId, optionId), input, opts()),
  );
}

export async function deleteShopOption(productId: number, optionId: number): Promise<void> {
  await api.delete<unknown>(endpoints.voice.shopOption(productId, optionId), opts());
}

// ── console: analytics ──────────────────────────────────────────────────────

export async function fetchShopAnalytics(query: ShopAnalyticsQuery = {}): Promise<ShopAnalytics> {
  return mapShopAnalytics(
    await api.get<unknown>(endpoints.voice.shopAnalytics, {
      ...opts(),
      query: { from: query.from, to: query.to },
    }),
  );
}

// ── console: Excel import ───────────────────────────────────────────────────

/** Downloads the `.xlsx` template (raw bytes, not the JSON envelope). */
export async function downloadShopImportTemplate(): Promise<Blob> {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE_URL}${endpoints.voice.shopImportTemplate}`, {
    method: "GET",
    headers: {
      Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/json",
      ...langHeaders(),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    credentials: "include",
  });
  if (!res.ok) {
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    const msg =
      body && typeof body === "object" && typeof (body as RawObject).message === "string"
        ? String((body as RawObject).message)
        : `Request failed with status ${res.status}`;
    throw new ApiError(res.status, msg, body);
  }
  return res.blob();
}

function importForm(file: File): FormData {
  const fd = new FormData();
  fd.append("file", file);
  return fd;
}

/** Never writes. `200` even when `errors` is not empty. */
export async function previewShopImport(file: File): Promise<ShopImportSummary> {
  return mapShopImportSummary(
    await api.post<unknown>(endpoints.voice.shopImportPreview, importForm(file), {
      ...opts(),
      timeoutMs: 60_000,
    }),
  );
}

/** All or nothing. A file with errors is `400` with the same summary in `data` (see `importSummaryFromError`). */
export async function confirmShopImport(file: File): Promise<ShopImportSummary> {
  return mapShopImportSummary(
    await api.post<unknown>(endpoints.voice.shopImportConfirm, importForm(file), {
      ...opts(),
      timeoutMs: 60_000,
    }),
  );
}

// ── hosted page (anonymous) ─────────────────────────────────────────────────

export type PublicShopErrorKind =
  | "not_found"
  | "forbidden_origin"
  | "grant_invalid"
  | "busy"
  | "unavailable"
  | "rate_limited"
  | "network"
  | "unknown";

export class PublicShopError extends Error {
  readonly status: number;
  readonly kind: PublicShopErrorKind;
  /** Seconds from `Retry-After` on a 429. */
  readonly retryAfter: number | null;
  /** The server message (already localised by Accept-Language) — safe to show as-is. */
  readonly serverMessage: string | null;

  constructor(
    status: number,
    kind: PublicShopErrorKind,
    serverMessage: string | null,
    retryAfter: number | null = null,
  ) {
    super(serverMessage || kind);
    this.name = "PublicShopError";
    this.status = status;
    this.kind = kind;
    this.serverMessage = serverMessage;
    this.retryAfter = retryAfter;
    Object.setPrototypeOf(this, PublicShopError.prototype);
  }
}

/** Same resolution rule as `API_BASE_URL`: the `/api` rewrite in the browser, the backend URL on the server. */
function publicBase(): string {
  return typeof window === "undefined"
    ? (process.env.NEXT_PUBLIC_API_URL ?? "https://api.rgeeb.com")
    : "/api";
}

/**
 * Classifies a public failure. 503 has two meanings (lines busy vs voice service down) that differ only
 * by message text; the doc forbids branching on English text, so both map to one retryable kind and the
 * server message is shown as-is.
 */
export function classifyPublicShopStatus(
  status: number,
  step: "settings" | "grant" | "redeem",
): PublicShopErrorKind {
  if (status === 404) return "not_found";
  if (status === 429) return "rate_limited";
  if (status === 403) return step === "redeem" ? "grant_invalid" : "forbidden_origin";
  if (status === 503) return "busy";
  if (status >= 500) return "unavailable";
  return "unknown";
}

async function publicRequest(
  path: string,
  step: "settings" | "grant" | "redeem",
  init: { method: "GET" | "POST"; body?: unknown; lang: "ar" | "en" },
): Promise<RawObject> {
  let res: Response;
  try {
    res = await fetch(`${publicBase()}${path}`, {
      method: init.method,
      cache: "no-store",
      credentials: "omit",
      headers: {
        Accept: "application/json",
        "Accept-Language": init.lang,
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new PublicShopError(0, "network", null);
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  const obj = (body && typeof body === "object" ? body : {}) as RawObject;
  const message = typeof obj.message === "string" && obj.message.trim() ? obj.message.trim() : null;

  if (!res.ok || obj.status === false) {
    const status = res.ok ? 400 : res.status;
    const retryRaw = res.headers?.get?.("retry-after");
    const retryAfter = retryRaw && !Number.isNaN(Number(retryRaw)) ? Number(retryRaw) : null;
    throw new PublicShopError(status, classifyPublicShopStatus(status, step), message, retryAfter);
  }
  return pickObject(obj);
}

export async function fetchPublicShopAdvisor(
  slug: string,
  lang: "ar" | "en",
): Promise<PublicShopAdvisor> {
  const d = await publicRequest(endpoints.publicShopAdvisor.settings(slug), "settings", {
    method: "GET",
    lang,
  });
  return {
    slug: s(d, "slug") ?? slug,
    name: s(d, "name") ?? "",
    language: (s(d, "language") ?? "ar") as VoiceLanguage,
    dialect: (s(d, "dialect") as VoiceDialect | null) ?? null,
    greeting: s(d, "greeting"),
    currency: s(d, "currency") ?? "SAR",
  };
}

/**
 * The shop window (products shown before a call). Optional: any failure - a backend without
 * the route, a rate limit, a network error - is `null`, and the page shows no window.
 */
export async function fetchPublicShopShowcase(
  slug: string,
  lang: "ar" | "en",
): Promise<PublicShopShowcase | null> {
  try {
    const d = await publicRequest(endpoints.publicShopAdvisor.products(slug), "settings", {
      method: "GET",
      lang,
    });
    const parsed = parseShowcase(d);
    return parsed.products.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

/** One-use grant, 60 s. Redeem it immediately. Never log it. */
export async function requestPublicShopGrant(
  slug: string,
  lang: "ar" | "en",
): Promise<PublicShopGrant> {
  const d = await publicRequest(endpoints.publicShopAdvisor.grant(slug), "grant", {
    method: "POST",
    lang,
  });
  return { grant: s(d, "grant") ?? "", expires_in: n(d, "expires_in", 60) };
}

/** LiveKit token (120 s, one room). Connect as soon as it returns. Never log it. */
export async function redeemPublicShopGrant(
  grant: string,
  lang: "ar" | "en",
): Promise<PublicShopSession> {
  const d = await publicRequest(endpoints.publicShopAdvisor.redeem, "redeem", {
    method: "POST",
    body: { grant },
    lang,
  });
  const url = s(d, "url") ?? "";
  const token = s(d, "token") ?? "";
  if (!url || !token) throw new PublicShopError(503, "unavailable", null);
  return {
    token,
    url,
    room: s(d, "room") ?? "",
    max_seconds: n(d, "max_seconds", 300),
    language: (s(d, "language") ?? "ar") as VoiceLanguage,
  };
}
