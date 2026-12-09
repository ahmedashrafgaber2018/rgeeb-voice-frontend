import {
  CACHE_TIMES as SHARED_CACHE_TIMES,
  GC_TIMES,
  POLL_INTERVALS as SHARED_POLL_INTERVALS,
} from "@ahmedashrafgaber2018/ui";
import type { VoiceCallsQuery } from "@/types/voice";
import type { ShopAnalyticsQuery, ShopProductsQuery } from "@/types/shopAdvisor";

export { GC_TIMES };

export const CACHE_TIMES = {
  ...SHARED_CACHE_TIMES,
  LIVE: SHARED_CACHE_TIMES.REALTIME,
} as const;

export const POLL_INTERVALS = {
  ...SHARED_POLL_INTERVALS,
  DOCUMENTS_PROCESSING: 4_000,
  LIVE_FALLBACK: SHARED_POLL_INTERVALS.TRANSIENT,
  INBOX: 30_000,
} as const;

export const queryKeys = {
  voice: {
    all: ["voice"] as const,
    tenant: () => [...queryKeys.voice.all, "tenant"] as const,
    agents: () => [...queryKeys.voice.all, "agents"] as const,
    agent: (id: string) => [...queryKeys.voice.all, "agent", id] as const,
    agentZoho: (id: string) => [...queryKeys.voice.all, "agent-zoho", id] as const,
    templates: () => [...queryKeys.voice.all, "templates"] as const,
    documents: () => [...queryKeys.voice.all, "documents"] as const,
    tools: () => [...queryKeys.voice.all, "tools"] as const,
    tool: (id: string) => [...queryKeys.voice.all, "tool", id] as const,
    calls: (f?: VoiceCallsQuery) => [...queryKeys.voice.all, "calls", f] as const,
    call: (id: string) => [...queryKeys.voice.all, "call", id] as const,
    usage: (period?: string) => [...queryKeys.voice.all, "usage", period ?? "current"] as const,
    snippet: () => [...queryKeys.voice.all, "snippet"] as const,
    connectors: () => [...queryKeys.voice.all, "connectors"] as const,
    zoho: () => [...queryKeys.voice.all, "zoho"] as const,
    voices: () => [...queryKeys.voice.all, "voices"] as const,
    voicesConsent: () => [...queryKeys.voice.all, "voices-consent"] as const,
    assignees: () => [...queryKeys.voice.all, "assignees"] as const,
    live: () => [...queryKeys.voice.all, "live"] as const,
    numbers: () => [...queryKeys.voice.all, "numbers"] as const,
    availableNumbers: (country?: string) =>
      [...queryKeys.voice.all, "available-numbers", country ?? "SA"] as const,
    inbox: () => [...queryKeys.voice.all, "inbox"] as const,
    shopAdvisor: () => [...queryKeys.voice.all, "shop-advisor"] as const,
    shopCatalog: () => [...queryKeys.voice.all, "shop-advisor", "catalog"] as const,
    shopProducts: (q?: ShopProductsQuery) =>
      [...queryKeys.voice.all, "shop-advisor", "products", q] as const,
    shopAnalytics: (q?: ShopAnalyticsQuery) =>
      [...queryKeys.voice.all, "shop-advisor", "analytics", q] as const,
  },
} as const;
