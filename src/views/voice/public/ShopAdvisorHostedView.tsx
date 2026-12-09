"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@ahmedashrafgaber2018/ui";
import { cn } from "@ahmedashrafgaber2018/ui";
import { ThemeToggle } from "@ahmedashrafgaber2018/ui";
import {
  fetchPublicShopAdvisor,
  fetchPublicShopShowcase,
  PublicShopError,
  redeemPublicShopGrant,
  requestPublicShopGrant,
} from "@/services/shopAdvisorService";
import {
  ShopCallClient,
  ShopCallError,
  type ShopCallState,
} from "@/lib/voice/shopCallClient";
import {
  filterShowcase,
  shopWindowVisible,
  SHOWCASE_ALL,
  showcaseCategories,
  storeLink,
  type PublicShopShowcase,
} from "@/lib/voice/shopShowcase";
import type {
  AssistantLiveState,
  LiveCaptionTurn,
  PublicShopAdvisor,
  ShopCard,
  ShopCardDetail,
  ShopStreamMessage,
} from "@/types/shopAdvisor";

type Lang = "ar" | "en";

type Phase =
  | { kind: "loading" }
  | { kind: "unavailable" }
  | { kind: "ready" }
  | { kind: "starting" }
  | { kind: "in_call" }
  | { kind: "ended" }
  | { kind: "error"; message: string; retryAt: number | null; retryable: boolean };

function browserLang(): Lang {
  if (typeof navigator === "undefined") return "ar";
  return (navigator.language || "ar").toLowerCase().startsWith("en") ? "en" : "ar";
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

function isSafeWebUrl(url?: string | null): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export interface ShopAdvisorHostedViewProps {
  slug: string;
}

/**
 * Anonymous hosted page `/voice/{slug}`:
 * - Loads public settings without auth.
 * - Prompts for microphone permission before requesting a one-time grant.
 * - Starts one LiveKit call via grant redemption.
 * - Connects LiveKit room, plays assistant audio, and registers `rqeeb.shop` text stream
 *   and `rqeeb.events` data packet handlers before connecting.
 * - Renders product card strip (at most 12 cards) with category filter chips and detail modal.
 * - Handles 30-second assistant timeout and rate limiting (429 Retry-After).
 */
export function ShopAdvisorHostedView({ slug }: ShopAdvisorHostedViewProps) {
  const { i18n } = useTranslation();
  const [lang, setLang] = React.useState<Lang>("ar");
  const [advisor, setAdvisor] = React.useState<PublicShopAdvisor | null>(null);
  const [phase, setPhase] = React.useState<Phase>({ kind: "loading" });
  const [callState, setCallState] = React.useState<ShopCallState>("idle");
  const [assistantLiveState, setAssistantLiveState] = React.useState<AssistantLiveState | null>(null);
  const [agentSpeaking, setAgentSpeaking] = React.useState(false);
  const [micLevel, setMicLevel] = React.useState(0);
  const [muted, setMuted] = React.useState(false);
  const [audioBlocked, setAudioBlocked] = React.useState(false);
  const [secondsLeft, setSecondsLeft] = React.useState(0);
  const [now, setNow] = React.useState(() => Date.now());

  // Live captions & product cards
  const [latestCaption, setLatestCaption] = React.useState<LiveCaptionTurn | null>(null);
  const [cards, setCards] = React.useState<ShopCard[]>([]);
  const [focusedCardId, setFocusedCardId] = React.useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = React.useState<string>("All");
  const [openCard, setOpenCard] = React.useState<ShopCardDetail | null>(null);
  const [callCurrency, setCallCurrency] = React.useState<string>("SAR");
  // Shop window: products a shopper can look at before talking (optional, see shopShowcase.ts)
  const [showcase, setShowcase] = React.useState<PublicShopShowcase | null>(null);
  const [showcaseCategory, setShowcaseCategory] = React.useState<string>(SHOWCASE_ALL);

  const clientRef = React.useRef<ShopCallClient | null>(null);
  const endAtRef = React.useRef<number>(0);
  const startingRef = React.useRef(false);
  const cardRefs = React.useRef<Map<number, HTMLDivElement>>(new Map());

  const t = React.useMemo(() => i18n.getFixedT(lang), [i18n, lang]);
  const dir = lang === "ar" ? "rtl" : "ltr";

  // Initial language: the browser's, until the advisor's language is known.
  React.useEffect(() => {
    setLang(browserLang());
  }, []);

  const loadSettings = React.useCallback(
    async (requestLang: Lang) => {
      setPhase({ kind: "loading" });
      try {
        const data = await fetchPublicShopAdvisor(slug, requestLang);
        setAdvisor(data);
        setCallCurrency(data.currency || "SAR");
        // The shop window never blocks the page: it arrives when it arrives, or not at all.
        void fetchPublicShopShowcase(slug, requestLang).then((window_) => setShowcase(window_));
        const pageLang: Lang =
          data.language === "en" ? "en" : data.language === "ar" ? "ar" : requestLang;
        setLang(pageLang);
        setPhase({ kind: "ready" });
      } catch (err) {
        const e = err instanceof PublicShopError ? err : null;
        if (e?.kind === "not_found") {
          setPhase({ kind: "unavailable" });
          return;
        }
        const retryAt =
          e?.kind === "rate_limited" ? Date.now() + Math.max(1, e.retryAfter ?? 30) * 1000 : null;
        setPhase({
          kind: "error",
          message:
            e?.kind === "rate_limited"
              ? i18n.getFixedT(requestLang)(
                  "voice.shopPublic.rateLimited",
                  "Too many attempts. Please wait a moment.",
                )
              : e?.kind === "network"
                ? i18n.getFixedT(requestLang)(
                    "voice.shopPublic.network",
                    "Connection problem. Check your internet and try again.",
                  )
                : (e?.serverMessage ??
                  i18n.getFixedT(requestLang)(
                    "voice.shopPublic.loadFailed",
                    "Could not load the assistant.",
                  )),
          retryAt,
          retryable: true,
        });
      }
    },
    [slug, i18n],
  );

  React.useEffect(() => {
    void loadSettings(browserLang());
  }, [loadSettings]);

  // Clock for the 429 countdown.
  React.useEffect(() => {
    if (phase.kind !== "error" || !phase.retryAt) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [phase]);

  // Call countdown → hang up at max_seconds (the server ends the call too).
  React.useEffect(() => {
    if (phase.kind !== "in_call") return;
    const id = setInterval(() => {
      const left = Math.ceil((endAtRef.current - Date.now()) / 1000);
      setSecondsLeft(Math.max(0, left));
      if (left <= 0) clientRef.current?.hangUp();
    }, 500);
    return () => clearInterval(id);
  }, [phase.kind]);

  // Leave the room when the page goes away.
  React.useEffect(() => {
    const onHide = () => clientRef.current?.hangUp();
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      clientRef.current?.hangUp();
    };
  }, []);

  const failWith = React.useCallback(
    (err: unknown) => {
      if (err instanceof ShopCallError) {
        setPhase({
          kind: "error",
          message:
            err.code === "mic_denied"
              ? t(
                  "voice.shopPublic.micDenied",
                  "Allow microphone access to talk to the assistant, then try again.",
                )
              : err.code === "assistant_timeout"
                ? t(
                    "voice.shopPublic.assistantUnavailableTimeout",
                    "The assistant is not available right now. Please try again later.",
                  )
                : t(
                    "voice.shopPublic.connectFailed",
                    "Could not connect the call. Please try again.",
                  ),
          retryAt: null,
          retryable: true,
        });
        return;
      }
      const e = err instanceof PublicShopError ? err : null;
      if (e?.kind === "not_found") {
        setPhase({ kind: "unavailable" });
        return;
      }
      if (e?.kind === "forbidden_origin") {
        // Wrong origin: retrying cannot help — no retry button.
        setPhase({
          kind: "error",
          message:
            e.serverMessage ??
            t("voice.shopPublic.unavailable", "This assistant is not available right now."),
          retryAt: null,
          retryable: false,
        });
        return;
      }
      if (e?.kind === "rate_limited") {
        setPhase({
          kind: "error",
          message: t("voice.shopPublic.rateLimited", "Too many attempts. Please wait a moment."),
          retryAt: Date.now() + Math.max(1, e.retryAfter ?? 30) * 1000,
          retryable: true,
        });
        return;
      }
      setPhase({
        kind: "error",
        message:
          e?.kind === "network"
            ? t("voice.shopPublic.network", "Connection problem. Check your internet and try again.")
            : (e?.serverMessage ??
              t("voice.shopPublic.connectFailed", "Could not connect the call. Please try again.")),
        retryAt: null,
        retryable: true,
      });
    },
    [t],
  );

  // Handle incoming stream messages on rqeeb.shop
  const handleShopMessage = React.useCallback((message: ShopStreamMessage) => {
    if (message.currency) {
      setCallCurrency(message.currency);
    }
    if (message.type === "products.show") {
      const slice = (message.products || []).slice(0, 12);
      setCards(slice);
      setFocusedCardId(message.focus_id ?? null);
      if (message.focus_id) {
        cardRefs.current.get(message.focus_id)?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
          inline: "center",
        });
      }
    } else if (message.type === "product.focus") {
      setFocusedCardId(message.product_id);
      setCards((prev) => {
        const exists = prev.some((c) => c.id === message.product_id);
        if (exists) return prev;
        return [...prev, message.product].slice(0, 12);
      });
      setTimeout(() => {
        cardRefs.current.get(message.product_id)?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
          inline: "center",
        });
      }, 50);
    } else if (message.type === "product.open") {
      setOpenCard(message.product);
    }
  }, []);

  const startCall = React.useCallback(async () => {
    if (startingRef.current || !advisor) return;
    startingRef.current = true;
    setPhase({ kind: "starting" });
    setMuted(false);
    setAudioBlocked(false);
    setCards([]);
    setFocusedCardId(null);
    setOpenCard(null);
    setLatestCaption(null);
    setAssistantLiveState(null);

    // 1. Ask for the microphone FIRST (section 8). If refused, show mic message and request NO grant.
    if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((trk) => trk.stop());
      } catch (err) {
        startingRef.current = false;
        failWith(new ShopCallError("mic_denied", (err as Error)?.message));
        return;
      }
    }

    // 2. grant → redeem immediately. A used/expired grant (403) or busy line (503) gets ONE fresh grant.
    const getSession = async (attempt: number) => {
      try {
        const { grant } = await requestPublicShopGrant(slug, lang);
        return await redeemPublicShopGrant(grant, lang);
      } catch (err) {
        const e = err instanceof PublicShopError ? err : null;
        if (attempt === 0 && (e?.kind === "grant_invalid" || e?.kind === "busy")) {
          return getSession(1);
        }
        throw err;
      }
    };

    try {
      const session = await getSession(0);
      const client = new ShopCallClient({
        url: session.url,
        token: session.token,
        onState: setCallState,
        onAgentSpeaking: setAgentSpeaking,
        onMicLevel: setMicLevel,
        onAudioBlocked: setAudioBlocked,
        onAssistantTimeout: () => {
          clientRef.current = null;
          setPhase({
            kind: "error",
            message: t(
              "voice.shopPublic.assistantUnavailableTimeout",
              "The assistant is not available right now. Please try again later.",
            ),
            retryAt: null,
            retryable: true,
          });
        },
        onAssistantState: (state) => {
          setAssistantLiveState(state);
          if (state === "speaking") setAgentSpeaking(true);
          else if (state === "listening" || state === "thinking") setAgentSpeaking(false);
        },
        onCaptionTurn: (turn) => setLatestCaption(turn),
        onCallEnding: () => {
          clientRef.current?.hangUp();
        },
        onShopMessage: handleShopMessage,
        onEnded: () => {
          clientRef.current = null;
          setAgentSpeaking(false);
          setPhase((p) => (p.kind === "in_call" ? { kind: "ended" } : p));
        },
      });
      clientRef.current = client;
      await client.connect();
      endAtRef.current = Date.now() + session.max_seconds * 1000;
      setSecondsLeft(session.max_seconds);
      setPhase({ kind: "in_call" });
    } catch (err) {
      clientRef.current?.hangUp();
      clientRef.current = null;
      failWith(err);
    } finally {
      startingRef.current = false;
    }
  }, [advisor, slug, lang, failWith, handleShopMessage, t]);

  const hangUp = () => clientRef.current?.hangUp();

  const toggleMute = async () => {
    const next = !muted;
    await clientRef.current?.setMuted(next);
    setMuted(next);
  };

  const retry = () => {
    if (!advisor) void loadSettings(lang);
    else void startCall();
  };

  const retryWait =
    phase.kind === "error" && phase.retryAt
      ? Math.max(0, Math.ceil((phase.retryAt - now) / 1000))
      : 0;
  // The page language is the shopper's choice (the assistant itself follows its own setting).
  const canSwitchLang = true;
  const inCall = phase.kind === "in_call";

  // Distinct non-null categories on screen. Hide under two categories (section 8).
  const distinctCategories = React.useMemo(() => {
    const set = new Set<string>();
    cards.forEach((c) => {
      if (c.category && c.category.trim()) set.add(c.category.trim());
    });
    return Array.from(set);
  }, [cards]);

  const showCategoryChips = distinctCategories.length >= 2;

  // Shop window. It stays on screen while the call connects and during the call, until the
  // assistant shows its own products: from then on the assistant's cards take its place.
  const windowCategories = React.useMemo(
    () => showcaseCategories(showcase?.products ?? []),
    [showcase],
  );
  const windowProducts = React.useMemo(
    () => filterShowcase(showcase?.products ?? [], showcaseCategory),
    [showcase, showcaseCategory],
  );
  const store = React.useMemo(() => storeLink(showcase?.products ?? []), [showcase]);
  const showWindow = shopWindowVisible(
    phase.kind,
    showcase?.products.length ?? 0,
    cards.length,
  );

  // The tab carries the assistant's name once it is known.
  React.useEffect(() => {
    if (advisor?.name && typeof document !== "undefined") document.title = advisor.name;
  }, [advisor?.name]);

  const displayedCards = React.useMemo(() => {
    if (!showCategoryChips || selectedCategory === "All") return cards;
    return cards.filter((c) => c.category === selectedCategory);
  }, [cards, showCategoryChips, selectedCategory]);

  return (
    <main
      dir={dir}
      lang={lang}
      className="min-h-[100dvh] flex flex-col bg-gradient-to-b from-primary/10 via-background to-background text-foreground"
    >
      <header className="w-full max-w-lg mx-auto flex items-center justify-between gap-3 px-5 pt-5">
        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          <ShoppingBag className="w-4 h-4 text-primary" aria-hidden="true" />
          <span>{t("voice.shopPublic.badge", "Shopping assistant")}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          {canSwitchLang && !inCall && (
            <button
              type="button"
              onClick={() => setLang((l) => (l === "ar" ? "en" : "ar"))}
              className="text-xs font-semibold rounded-full border border-border px-3 py-1 hover:bg-muted transition-colors"
            >
              {lang === "ar" ? "English" : "العربية"}
            </button>
          )}
        </div>
      </header>

      <section className="flex-1 w-full max-w-2xl mx-auto flex flex-col items-center justify-center gap-6 px-4 py-8 text-center">
        {phase.kind === "loading" && (
          <div className="flex flex-col items-center gap-3 text-muted-foreground" role="status">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <span className="text-sm">{t("voice.shopPublic.loading", "Loading…")}</span>
          </div>
        )}

        {phase.kind === "unavailable" && (
          <div className="flex flex-col items-center gap-3" role="alert">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
              <PhoneOff className="w-7 h-7 text-muted-foreground" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">
              {t("voice.shopPublic.unavailableTitle", "Assistant unavailable")}
            </h1>
            <p className="text-sm text-muted-foreground max-w-xs">
              {t("voice.shopPublic.unavailable", "This assistant is not available right now.")}
            </p>
          </div>
        )}

        {advisor && phase.kind !== "unavailable" && phase.kind !== "loading" && (
          <>
            <div className="space-y-1">
              <h1 className="text-2xl font-bold tracking-tight" dir="auto">
                {advisor.name}
              </h1>
              {advisor.greeting && !inCall && (
                <p className="text-sm text-muted-foreground max-w-sm mx-auto" dir="auto">
                  “{advisor.greeting}”
                </p>
              )}
            </div>

            {/* Orb animation */}
            <div className="relative flex items-center justify-center w-40 h-40">
              <span
                aria-hidden="true"
                className={cn(
                  "absolute inset-0 rounded-full transition-transform duration-300",
                  inCall && agentSpeaking
                    ? "bg-primary/20 scale-125 animate-pulse"
                    : inCall && assistantLiveState === "thinking"
                      ? "bg-primary/25 scale-110 animate-ping"
                      : "bg-primary/10 scale-90",
                )}
              />
              <span
                aria-hidden="true"
                className="absolute inset-4 rounded-full bg-primary/20 transition-transform duration-150"
                style={{
                  transform: `scale(${inCall ? 1 + micLevel / 220 : 1})`,
                }}
              />
              <div
                className={cn(
                  "relative w-24 h-24 rounded-full flex items-center justify-center shadow-lg transition-colors",
                  inCall
                    ? "bg-primary text-primary-foreground"
                    : "bg-card border border-border",
                )}
              >
                {phase.kind === "starting" ? (
                  <Loader2 className="w-9 h-9 animate-spin text-primary" />
                ) : inCall ? (
                  assistantLiveState === "thinking" ? (
                    <Sparkles className="w-9 h-9 animate-spin" />
                  ) : agentSpeaking ? (
                    <Volume2 className="w-9 h-9" />
                  ) : (
                    <Mic className="w-9 h-9" />
                  )
                ) : (
                  <ShoppingBag className="w-9 h-9 text-primary" />
                )}
              </div>
            </div>

            {/* Status & Clock */}
            <div className="min-h-[2.5rem] space-y-1" aria-live="polite">
              {phase.kind === "ready" && (
                <p className="text-sm text-muted-foreground">
                  {t(
                    "voice.shopPublic.readyHint",
                    "Tap to talk. Ask about products, sizes and prices.",
                  )}{" "}
                  <span className="whitespace-nowrap font-medium">
                    {t("voice.shopPublic.pricesIn", "Prices in {{currency}}", {
                      currency: advisor.currency,
                    })}
                  </span>
                </p>
              )}
              {phase.kind === "starting" && (
                <p className="text-sm text-muted-foreground">
                  {t("voice.shopPublic.connecting", "Connecting…")}
                </p>
              )}
              {inCall && (
                <>
                  <p className="text-sm font-semibold">
                    {callState === "reconnecting"
                      ? t("voice.shopPublic.reconnecting", "Reconnecting…")
                      : assistantLiveState === "thinking"
                        ? t("voice.shopPublic.thinking", "Thinking…")
                        : assistantLiveState === "handoff" ||
                            assistantLiveState === "handoff_requested"
                          ? t("voice.shopPublic.transferring", "Transferring…")
                          : agentSpeaking
                            ? t("voice.shopPublic.speaking", "{{name}} is speaking", {
                                name: advisor.name,
                              })
                            : muted
                              ? t("voice.shopPublic.muted", "You are muted")
                              : t("voice.shopPublic.listening", "Listening…")}
                  </p>
                  <p className="text-xs font-mono tabular-nums text-muted-foreground" dir="ltr">
                    {formatClock(secondsLeft)}
                  </p>
                </>
              )}
              {phase.kind === "ended" && (
                <p className="text-sm text-muted-foreground">
                  {t("voice.shopPublic.ended", "Call ended. Thanks for talking to us!")}
                </p>
              )}
              {phase.kind === "error" && (
                <p
                  className="flex items-start justify-center gap-1.5 text-sm text-destructive"
                  role="alert"
                >
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{phase.message}</span>
                </p>
              )}
            </div>

            {/* Captions bubble */}
            {inCall && latestCaption && latestCaption.text && (
              <div
                className={cn(
                  "max-w-md w-full px-4 py-2.5 rounded-2xl text-xs leading-relaxed transition-all",
                  latestCaption.role === "assistant"
                    ? "bg-primary/10 text-foreground border border-primary/20"
                    : "bg-muted text-muted-foreground",
                )}
                dir="auto"
              >
                <span className="font-semibold block mb-0.5 opacity-70">
                  {latestCaption.role === "assistant" ? advisor.name : t("voice.shopPublic.start", "You")}
                </span>
                <span>{latestCaption.text}</span>
              </div>
            )}

            {/* Product Cards Strip */}
            {inCall && cards.length > 0 && (
              <div className="w-full space-y-3 pt-2">
                {showCategoryChips && (
                  <div className="flex items-center justify-center flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory("All")}
                      className={cn(
                        "text-xs px-3 py-1 rounded-full transition-colors font-medium",
                        selectedCategory === "All"
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "bg-muted text-muted-foreground hover:bg-muted/80",
                      )}
                    >
                      {t("voice.shopPublic.allCategories", "All")}
                    </button>
                    {distinctCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={cn(
                          "text-xs px-3 py-1 rounded-full transition-colors font-medium",
                          selectedCategory === cat
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "bg-muted text-muted-foreground hover:bg-muted/80",
                        )}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}

                <div className="w-full flex gap-3 overflow-x-auto pb-2 pt-1 px-2 snap-x snap-mandatory scrollbar-thin">
                  {displayedCards.map((card) => {
                    const isFocused = card.id === focusedCardId;
                    const safeImage =
                      card.image_url && card.image_url.startsWith("https://")
                        ? card.image_url
                        : null;
                    const singlePrice =
                      card.options.length === 1 && card.options[0]?.name === "";

                    return (
                      <div
                        key={card.id}
                        ref={(el) => {
                          if (el) cardRefs.current.set(card.id, el);
                          else cardRefs.current.delete(card.id);
                        }}
                        className={cn(
                          "min-w-[190px] max-w-[210px] w-full shrink-0 snap-center rounded-xl border bg-card p-3 text-start flex flex-col justify-between transition-all cursor-pointer shadow-sm hover:shadow",
                          isFocused
                            ? "border-primary ring-2 ring-primary/40 shadow-md scale-[1.02]"
                            : "border-border",
                        )}
                        onClick={() => setOpenCard(card)}
                      >
                        <div>
                          <div className="w-full aspect-video rounded-lg bg-muted flex items-center justify-center overflow-hidden mb-2 relative">
                            {safeImage ? (

                              <img
                                src={safeImage}
                                alt={card.title}
                                className="w-full h-full object-cover"
                                loading="lazy"
                              />
                            ) : (
                              <ShoppingBag className="w-6 h-6 text-muted-foreground/50" />
                            )}
                            {card.category && (
                              <Badge
                                variant="secondary"
                                className="absolute top-1.5 start-1.5 text-[10px] px-1.5 py-0 bg-background/80 backdrop-blur"
                              >
                                {card.category}
                              </Badge>
                            )}
                          </div>
                          <h3
                            className="font-medium text-xs text-foreground line-clamp-2 leading-snug"
                            dir="auto"
                          >
                            {card.title}
                          </h3>
                        </div>

                        <div className="pt-2 mt-2 border-t border-border flex items-center justify-between gap-1">
                          <span className="text-xs font-semibold text-primary font-mono tabular-nums" dir="ltr">
                            {singlePrice
                              ? `${card.price_from} ${callCurrency}`
                              : t("voice.shopPublic.startingPrice", "From {{price}} {{currency}}", {
                                  price: card.price_from,
                                  currency: callCurrency,
                                })}
                          </span>
                          {isSafeWebUrl(card.url) && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                window.open(card.url, "_blank", "noopener,noreferrer");
                              }}
                              className="text-muted-foreground hover:text-foreground p-1 transition-colors"
                              title={t("voice.shopPublic.viewAtStore", "View at store")}
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {audioBlocked && inCall && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void clientRef.current?.startAudio()}
              >
                <Volume2 className="w-4 h-4 me-1.5" />
                {t("voice.shopPublic.enableAudio", "Tap to hear the assistant")}
              </Button>
            )}

            {/* Controls */}
            <div className="flex items-center justify-center gap-3">
              {(phase.kind === "ready" || phase.kind === "ended") && (
                <Button
                  type="button"
                  size="lg"
                  className="rounded-full px-8 gap-2 shadow-md hover:shadow-lg transition-shadow"
                  onClick={() => void startCall()}
                >
                  <Mic className="w-5 h-5" />
                  {phase.kind === "ended"
                    ? t("voice.shopPublic.callAgain", "Talk again")
                    : t("voice.shopPublic.start", "Start talking")}
                </Button>
              )}
              {phase.kind === "error" && phase.retryable && (
                <Button
                  type="button"
                  size="lg"
                  className="rounded-full px-8 gap-2"
                  onClick={retry}
                  disabled={retryWait > 0}
                >
                  <RotateCcw className="w-5 h-5" />
                  {retryWait > 0
                    ? t("voice.shopPublic.retryIn", "Try again in {{seconds}}s", {
                        seconds: retryWait,
                      })
                    : t("voice.shopPublic.retry", "Try again")}
                </Button>
              )}
              {inCall && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="w-14 h-14 rounded-full"
                    onClick={() => void toggleMute()}
                    aria-pressed={muted}
                    aria-label={
                      muted
                        ? t("voice.shopPublic.unmute", "Unmute")
                        : t("voice.shopPublic.mute", "Mute")
                    }
                  >
                    {muted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="w-14 h-14 rounded-full"
                    onClick={hangUp}
                    aria-label={t("voice.shopPublic.hangUp", "End call")}
                  >
                    <PhoneOff className="w-6 h-6" />
                  </Button>
                </>
              )}
            </div>
          </>
        )}

        {/* Shop window: what the store sells - before, during (until the assistant shows cards) and after a call */}
        {advisor && showWindow && (
          <div className="w-full space-y-3 pt-4 text-start" data-testid="shop-window">
            <h2 className="text-sm font-semibold text-muted-foreground px-1">
              {t("voice.shopPublic.windowTitle", "You might like")}
            </h2>
            {windowCategories.length >= 2 && (
              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
                {[SHOWCASE_ALL, ...windowCategories].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setShowcaseCategory(cat)}
                    aria-pressed={showcaseCategory === cat}
                    className={cn(
                      "shrink-0 text-xs px-3 py-1.5 rounded-full transition-colors font-medium border",
                      showcaseCategory === cat
                        ? "bg-primary text-primary-foreground border-primary shadow-sm"
                        : "bg-card text-muted-foreground border-border hover:bg-muted",
                    )}
                  >
                    {cat === SHOWCASE_ALL ? t("voice.shopPublic.allCategories", "All") : cat}
                  </button>
                ))}
              </div>
            )}
            <div className="w-full flex gap-3 overflow-x-auto pb-2 pt-1 snap-x snap-mandatory scrollbar-thin">
              {windowProducts.map((product) => (
                <a
                  key={product.url}
                  href={product.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-w-[150px] max-w-[170px] w-full shrink-0 snap-start rounded-xl border border-border bg-card p-2.5 flex flex-col justify-between shadow-sm hover:shadow hover:border-primary/40 transition-all"
                >
                  <div className="w-full aspect-[4/3] rounded-lg bg-muted flex items-center justify-center overflow-hidden mb-2">
                    {product.image_url ? (

                      <img
                        src={product.image_url}
                        alt={product.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <ShoppingBag className="w-6 h-6 text-muted-foreground/50" />
                    )}
                  </div>
                  <h3
                    className="font-medium text-xs text-foreground line-clamp-2 leading-snug"
                    dir="auto"
                  >
                    {product.title}
                  </h3>
                  {product.price_from && (
                    <span
                      className="pt-1.5 text-xs font-semibold text-primary font-mono tabular-nums"
                      dir="ltr"
                    >
                      {product.price_from} {showcase?.currency}
                    </span>
                  )}
                </a>
              ))}
            </div>
            {store && (
              <a
                href={store.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground px-1"
              >
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
                {t("voice.shopPublic.visitStore", "Visit the store")} · <span dir="ltr">{store.host}</span>
              </a>
            )}
          </div>
        )}

        {!advisor && phase.kind === "error" && (
          <div className="flex flex-col items-center gap-4" role="alert">
            <AlertCircle className="w-8 h-8 text-destructive" />
            <p className="text-sm text-muted-foreground max-w-xs">{phase.message}</p>
            {phase.retryable && (
              <Button type="button" onClick={retry} disabled={retryWait > 0} className="gap-2">
                <RotateCcw className="w-4 h-4" />
                {retryWait > 0
                  ? t("voice.shopPublic.retryIn", "Try again in {{seconds}}s", {
                      seconds: retryWait,
                    })
                  : t("voice.shopPublic.retry", "Try again")}
              </Button>
            )}
          </div>
        )}
      </section>

      {/* Product Detail Modal */}
      <Dialog open={!!openCard} onOpenChange={(open) => !open && setOpenCard(null)}>
        <DialogContent className="max-w-md p-5" dir={dir}>
          {openCard && (
            <div className="space-y-4">
              <DialogHeader className="text-start">
                <div className="flex items-start justify-between gap-2">
                  <DialogTitle className="text-lg font-bold" dir="auto">
                    {openCard.title}
                  </DialogTitle>
                </div>
                {openCard.category && (
                  <Badge variant="secondary" className="w-fit text-xs">
                    {openCard.category}
                  </Badge>
                )}
              </DialogHeader>

              {openCard.image_url && openCard.image_url.startsWith("https://") && (
                <div className="w-full aspect-video rounded-lg overflow-hidden bg-muted">
                  <img
                    src={openCard.image_url}
                    alt={openCard.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {openCard.description && (
                <p className="text-sm text-muted-foreground leading-relaxed" dir="auto">
                  {openCard.description}
                </p>
              )}

              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("voice.shopPublic.options", "Options & Prices")}
                </h4>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pe-1">
                  {openCard.options.map((opt) => (
                    <div
                      key={opt.id}
                      className="flex items-center justify-between py-1.5 px-3 rounded-md bg-muted/50 text-xs"
                    >
                      <span className="font-medium text-foreground" dir="auto">
                        {opt.name || openCard.title}
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-primary" dir="ltr">
                        {opt.price} {callCurrency}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setOpenCard(null)}
                >
                  <X className="w-4 h-4 me-1" />
                  {t("voice.shopPublic.close", "Close")}
                </Button>
                {isSafeWebUrl(openCard.url) && (
                  <Button
                    type="button"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => {
                      window.open(openCard.url, "_blank", "noopener,noreferrer");
                    }}
                  >
                    <ExternalLink className="w-4 h-4" />
                    {t("voice.shopPublic.viewAtStore", "View at store")}
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <footer className="w-full max-w-lg mx-auto px-5 pb-6 text-center text-[11px] text-muted-foreground space-y-1">
        <p>{t("voice.shopPublic.micNote", "Uses your microphone during the call only.")}</p>
        <p>
          {t("voice.shopPublic.poweredBy", "Powered by")}{" "}
          <span className="font-semibold text-foreground">Rgeeb Voice</span>
        </p>
      </footer>
    </main>
  );
}

export default ShopAdvisorHostedView;
