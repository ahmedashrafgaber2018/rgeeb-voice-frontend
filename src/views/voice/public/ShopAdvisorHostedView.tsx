"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, PhoneOff, RotateCcw, ShoppingBag } from "lucide-react";
import { Button, Skeleton, ThemeToggle } from "@ahmedashrafgaber2018/ui";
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
  shopWindowVisible,
  SHOWCASE_ALL,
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
import { HostedCallOrb } from "./shop-hosted/HostedCallOrb";
import { HostedCardsStrip } from "./shop-hosted/HostedCardsStrip";
import { HostedShopWindow } from "./shop-hosted/HostedShopWindow";
import { HostedProductModal } from "./shop-hosted/HostedProductModal";
import { browserLang, type Lang, type Phase } from "./shop-hosted/types";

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

  // The tab carries the assistant's name once it is known.
  React.useEffect(() => {
    if (advisor?.name && typeof document !== "undefined") document.title = advisor.name;
  }, [advisor?.name]);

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
    const getSession = async (
      attempt: number,
    ): ReturnType<typeof redeemPublicShopGrant> => {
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
  const inCall = phase.kind === "in_call";
  const showWindow = shopWindowVisible(
    phase.kind,
    showcase?.products.length ?? 0,
    cards.length,
  );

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
          {!inCall && (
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
          <div
            className="flex flex-col items-center gap-5 w-full max-w-md"
            role="status"
            aria-label={t("voice.shopPublic.loading", "Loading…")}
          >
            <div className="space-y-2 flex flex-col items-center">
              <Skeleton className="h-7 w-44 rounded-lg" />
              <Skeleton className="h-4 w-64 rounded-md" />
            </div>
            <Skeleton className="w-32 h-32 rounded-full" />
            <Skeleton className="h-4 w-56 rounded-md" />
            <Skeleton className="h-12 w-44 rounded-full" />
            <div className="w-full flex gap-3 pt-4 overflow-hidden">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-36 w-40 shrink-0 rounded-xl" />
              ))}
            </div>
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
          <HostedCallOrb
            t={t}
            advisor={advisor}
            phase={phase}
            callState={callState}
            assistantLiveState={assistantLiveState}
            agentSpeaking={agentSpeaking}
            micLevel={micLevel}
            muted={muted}
            audioBlocked={audioBlocked}
            secondsLeft={secondsLeft}
            retryWait={retryWait}
            latestCaption={latestCaption}
            onStartCall={() => void startCall()}
            onRetry={retry}
            onToggleMute={() => void toggleMute()}
            onHangUp={hangUp}
            onEnableAudio={() => void clientRef.current?.startAudio()}
          >
            {inCall && (
              <HostedCardsStrip
                t={t}
                cards={cards}
                focusedCardId={focusedCardId}
                callCurrency={callCurrency}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                onOpenCard={setOpenCard}
                cardRefs={cardRefs}
              />
            )}
          </HostedCallOrb>
        )}

        {advisor && showWindow && (
          <HostedShopWindow
            t={t}
            showcase={showcase}
            selectedCategory={showcaseCategory}
            onSelectCategory={setShowcaseCategory}
          />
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

      <HostedProductModal
        t={t}
        dir={dir}
        openCard={openCard}
        callCurrency={callCurrency}
        onClose={() => setOpenCard(null)}
      />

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
