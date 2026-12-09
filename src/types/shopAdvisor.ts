/**
 * Shop Advisor — one shopping assistant per Voice workspace (backend "Shop Advisor — frontend integration").
 *
 * Prices are ALWAYS strings (`"15.00"`, `"1.250"`, `"500"`): a JS number drops the third decimal used by
 * KWD / BHD / OMR, so nothing in this module ever converts a price to `number`.
 */
import type { VoiceDialect, VoiceLanguage } from "@/types/voice";

export interface ShopAdvisor {
  id: string;
  slug: string;
  hosted_url: string;
  name: string;
  language: VoiceLanguage;
  dialect: VoiceDialect | null;
  voice_id: string;
  voice_id_en: string | null;
  greeting: string | null;
  instructions: string | null;
  max_call_seconds: number;
  is_active: boolean;
  currency: string;
  created_at: string | null;
  updated_at: string | null;
}

/** POST /shop-advisor. `currency` is create-only (later changes go to PUT /catalog). */
export interface ShopAdvisorCreateInput {
  slug: string;
  name: string;
  language: VoiceLanguage;
  voice_id: string;
  dialect?: VoiceDialect | null;
  voice_id_en?: string | null;
  greeting?: string | null;
  instructions?: string | null;
  max_call_seconds?: number;
  is_active?: boolean;
  currency?: string;
}

/** PUT /shop-advisor — partial; send only the keys that change. */
export type ShopAdvisorUpdateInput = Partial<Omit<ShopAdvisorCreateInput, "currency">>;

export interface ShopCatalog {
  currency: string;
  product_count: number;
  product_limit: number;
}

export interface ShopOption {
  id: number;
  /** `""` = a product sold at one price (show the price only). */
  option_name: string;
  price: string;
  sku: string | null;
}

export interface ShopProduct {
  id: number;
  title: string;
  url: string;
  description: string | null;
  image_url: string | null;
  category: string | null;
  price_from: string | null;
  options: ShopOption[];
  created_at: string | null;
  updated_at: string | null;
}

export interface ShopOptionInput {
  option_name?: string;
  price: string;
  sku?: string | null;
}

export interface ShopProductCreateInput {
  title: string;
  url: string;
  description?: string | null;
  image_url?: string | null;
  category?: string | null;
  options: ShopOptionInput[];
}

/** PUT /products/{id} — product fields only; `options` is ignored by the server. */
export type ShopProductUpdateInput = Partial<Omit<ShopProductCreateInput, "options">>;

export interface ShopProductsQuery {
  page?: number;
  per_page?: number;
  category?: string;
  search?: string;
}

export interface ShopPagination {
  total: number;
  count: number;
  per_page: number;
  current_page: number;
  total_pages: number;
}

export interface ShopProductsPage {
  items: ShopProduct[];
  pagination: ShopPagination;
}

export interface ShopImportRowError {
  row: number;
  message: string;
}

export interface ShopImportSummary {
  new_products: number;
  updated_products: number;
  unchanged_products: number;
  new_options: number;
  updated_options: number;
  unchanged_options: number;
  errors: ShopImportRowError[];
}

export interface ShopAnalyticsCounts {
  product_shown: number;
  product_focused: number;
  product_opened: number;
}

export interface ShopAnalyticsProduct extends ShopAnalyticsCounts {
  product_id: number | null;
  title: string;
  deleted: boolean;
}

export interface ShopAnalytics {
  from: string;
  to: string;
  totals: ShopAnalyticsCounts;
  products: ShopAnalyticsProduct[];
}

export interface ShopAnalyticsQuery {
  from?: string;
  to?: string;
}

// ── Hosted page (anonymous) ────────────────────────────────────────────────

export interface PublicShopAdvisor {
  slug: string;
  name: string;
  language: VoiceLanguage;
  dialect: VoiceDialect | null;
  greeting: string | null;
  currency: string;
}

export interface PublicShopGrant {
  grant: string;
  expires_in: number;
}

export interface PublicShopSession {
  token: string;
  url: string;
  room: string;
  max_seconds: number;
  language: VoiceLanguage;
}

// ── Live call & Product Cards (LiveKit rqeeb.shop & rqeeb.events) ────────────

export interface ShopCardOption {
  id: number;
  /** Empty string `""` represents a single-price product with no option name. */
  name: string;
  price: string;
}

export interface ShopCard {
  id: number;
  title: string;
  url: string;
  image_url: string | null;
  category: string | null;
  price_from: string;
  options: ShopCardOption[];
}

export interface ShopCardDetail extends ShopCard {
  description?: string | null;
}

export type ShopStreamMessage =
  | {
      v: 1;
      type: "products.show";
      seq: number;
      currency: string;
      focus_id: number | null;
      products: ShopCard[];
    }
  | {
      v: 1;
      type: "product.focus";
      seq: number;
      currency: string;
      product_id: number;
      product: ShopCard;
    }
  | {
      v: 1;
      type: "product.open";
      seq: number;
      currency: string;
      product_id: number;
      product: ShopCardDetail;
    };

export type AssistantLiveState =
  "listening" | "thinking" | "speaking" | "handoff_requested" | "handoff";

export interface LiveCaptionTurn {
  role: "user" | "assistant";
  text: string;
}

export interface LiveCallStartedEvent {
  agent_id: string;
  started_at: string;
  source: string;
}

export interface LiveCallEndingEvent {
  outcome?: string;
  seconds?: number;
}
