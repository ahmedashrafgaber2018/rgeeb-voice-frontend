import { env } from "@/lib/env";

/** Base URL for Voice API. Browser uses same-origin `/api` (rewritten to voice-api.rgeeb.com). */
export const API_BASE_URL = typeof window !== "undefined" ? "/api" : `${env.apiUrl}/api`;

const TOKEN_STORAGE_KEY = "voice.auth.token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export const getAuthToken = getStoredToken;

export function setStoredToken(token: string | null, role?: "admin" | "customer") {
  if (typeof window === "undefined") return;
  try {
    if (token) window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    /* ignore */
  }
  if (token) {
    document.cookie = `voice.auth.token=${encodeURIComponent(token)}; path=/; max-age=2592000; samesite=lax`;
    if (role) document.cookie = `voice.auth.role=${role}; path=/; max-age=2592000; samesite=lax`;
  } else {
    document.cookie = "voice.auth.token=; path=/; max-age=0; samesite=lax";
    document.cookie = "voice.auth.role=; path=/; max-age=0; samesite=lax";
  }
}

/** Exact `ar` or `en` required by Voice API (not `ar-SA` or `en-US`). */
export function activeLang(): "ar" | "en" {
  if (typeof document !== "undefined" && document.documentElement.lang?.toLowerCase().startsWith("ar")) {
    return "ar";
  }
  return "en";
}

export class ApiError extends Error {
  readonly status: number;
  readonly body: unknown;
  readonly data: unknown;
  readonly retryAfterSec: number | null;

  constructor(status: number, message: string, body?: unknown, retryAfterSec: number | null = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
    this.data = (body as { data?: unknown } | null)?.data ?? null;
    this.retryAfterSec = retryAfterSec;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

export const VOICE_UNAUTHORIZED_EVENT = "voice:unauthorized";

export interface RequestOpts {
  params?: Record<string, string | number | boolean | undefined | null>;
  query?: Record<string, string | number | boolean | undefined | null>;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** Skip sending Authorization header (for anonymous public routes). */
  skipAuth?: boolean;
  /** Skip auto-logout event on 401 (e.g. login screen). */
  skipAuthRedirect?: boolean;
  /** Timeout in ms (use ~120_000 for voice cloning uploads). */
  timeoutMs?: number;
}

function buildUrl(path: string, params?: RequestOpts["params"]): string {
  const clean = path.startsWith("/api/") ? path.slice(4) : path;
  const base = typeof window !== "undefined" ? `${window.location.origin}/api` : `${env.apiUrl}/api`;
  const url = new URL(`${base}${clean.startsWith("/") ? clean : `/${clean}`}`);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
    }
  }
  return typeof window !== "undefined" ? `${url.pathname}${url.search}` : url.toString();
}

async function request<T = unknown>(method: string, path: string, body?: unknown, opts?: RequestOpts): Promise<T> {
  const token = getStoredToken();
  const lang = activeLang();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Accept-Language": lang,
    ...(opts?.headers ?? {}),
  };
  if (token && !opts?.skipAuth) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  let controller: AbortController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let signal = opts?.signal;
  if (opts?.timeoutMs && !signal) {
    controller = new AbortController();
    signal = controller.signal;
    timer = setTimeout(() => controller?.abort(), opts.timeoutMs);
  }

  try {
    const res = await fetch(buildUrl(path, opts?.params ?? opts?.query), {
      method,
      headers,
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
      signal,
      cache: "no-store",
    });

    if (!res.ok) {
      const retryHeader = res.headers.get("Retry-After");
      const retryAfterSec = retryHeader && /^\d+$/.test(retryHeader) ? Number(retryHeader) : null;
      let errBody: Record<string, unknown> | null = null;
      try {
        errBody = (await res.json()) as Record<string, unknown>;
      } catch {
        // non-JSON
      }
      const msg = typeof errBody?.message === "string" ? errBody.message : `HTTP ${res.status}`;
      if (res.status === 401 && !opts?.skipAuthRedirect && typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent(VOICE_UNAUTHORIZED_EVENT));
      }
      throw new ApiError(res.status, msg, errBody, retryAfterSec);
    }

    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function downloadBlob(path: string): Promise<Blob> {
  const token = getStoredToken();
  const headers: Record<string, string> = { "Accept-Language": activeLang() };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(buildUrl(path), { headers, cache: "no-store" });
  if (!res.ok) {
    if (res.status === 401 && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(VOICE_UNAUTHORIZED_EVENT));
    }
    throw new ApiError(res.status, `HTTP ${res.status}`);
  }
  return res.blob();
}

export const api = {
  get: <T = unknown>(path: string, opts?: RequestOpts) => request<T>("GET", path, undefined, opts),
  post: <T = unknown>(path: string, body?: unknown, opts?: RequestOpts) => request<T>("POST", path, body, opts),
  put: <T = unknown>(path: string, body?: unknown, opts?: RequestOpts) => request<T>("PUT", path, body, opts),
  patch: <T = unknown>(path: string, body?: unknown, opts?: RequestOpts) => request<T>("PATCH", path, body, opts),
  delete: <T = unknown>(path: string, opts?: RequestOpts) => request<T>("DELETE", path, undefined, opts),
};
