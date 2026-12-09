/**
 * The shop window of the hosted Shop Advisor page (`/voice/{slug}`): the products a shopper
 * can look at BEFORE talking. Data comes from `GET /public/voice/shop-advisor/{slug}/products`
 * (title, url, image_url, category, price_from - no ids). A backend without that route
 * answers 404 and the page simply has no window.
 */
export interface ShowcaseProduct {
  title: string;
  url: string;
  image_url: string | null;
  category: string | null;
  price_from: string | null;
}

export interface PublicShopShowcase {
  currency: string;
  products: ShowcaseProduct[];
}

export const SHOWCASE_ALL = "__all__";

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/** http(s) only - anything else (javascript:, data:, relative text) is not a link. */
export function safeWebUrl(url: unknown): string | null {
  const raw = text(url);
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

/** Images are shown from https only (the page itself is https). */
export function safeImageUrl(url: unknown): string | null {
  const safe = safeWebUrl(url);
  return safe && safe.startsWith("https://") ? safe : null;
}

/** The API payload → products that can be shown: a title and a real link are required. */
export function parseShowcase(data: unknown): PublicShopShowcase {
  const obj = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
  const list = Array.isArray(obj.products) ? obj.products : [];
  const products: ShowcaseProduct[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const title = text(row.title);
    const url = safeWebUrl(row.url);
    if (!title || !url) continue;
    products.push({
      title,
      url,
      image_url: safeImageUrl(row.image_url),
      category: text(row.category),
      price_from: text(row.price_from),
    });
  }
  return { currency: text(obj.currency) ?? "SAR", products };
}

/** Categories in the order they first appear. */
export function showcaseCategories(products: ReadonlyArray<ShowcaseProduct>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of products) {
    if (p.category && !seen.has(p.category)) {
      seen.add(p.category);
      out.push(p.category);
    }
  }
  return out;
}

export function filterShowcase(
  products: ReadonlyArray<ShowcaseProduct>,
  category: string,
): ShowcaseProduct[] {
  if (category === SHOWCASE_ALL) return [...products];
  return products.filter((p) => p.category === category);
}

/**
 * The store's own address: the origin most products link to. Shown as "Visit the store".
 * Null when there are no products.
 */
export function storeLink(
  products: ReadonlyArray<ShowcaseProduct>,
): { href: string; host: string } | null {
  const counts = new Map<string, number>();
  for (const p of products) {
    try {
      const origin = new URL(p.url).origin;
      counts.set(origin, (counts.get(origin) ?? 0) + 1);
    } catch {
      /* not a link */
    }
  }
  let best: string | null = null;
  let bestCount = 0;
  for (const [origin, count] of counts) {
    if (count > bestCount) {
      best = origin;
      bestCount = count;
    }
  }
  if (!best) return null;
  return { href: best, host: new URL(best).host.replace(/^www\./, "") };
}

/**
 * When the shop window is on screen. Before a call, while it connects, during the call as long
 * as the assistant has not shown products of its own, and after the call. Never while the page
 * is loading or unavailable, and never without products.
 */
export function shopWindowVisible(
  phase: string,
  windowProducts: number,
  assistantCards: number,
): boolean {
  if (windowProducts <= 0) return false;
  if (phase === "ready" || phase === "ended" || phase === "error" || phase === "starting")
    return true;
  if (phase === "in_call") return assistantCards === 0;
  return false;
}
