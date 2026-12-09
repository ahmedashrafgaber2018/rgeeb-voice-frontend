"use client";

import * as React from "react";
import type { TFunction } from "i18next";
import {
  AlertCircle,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Volume2,
} from "lucide-react";
import { Button, cn } from "@ahmedashrafgaber2018/ui";
import type { ShopCallState } from "@/lib/voice/shopCallClient";
import type { AssistantLiveState, LiveCaptionTurn, PublicShopAdvisor } from "@/types/shopAdvisor";
import { formatClock, type Phase } from "./types";

export interface HostedCallOrbProps {
  t: TFunction;
  advisor: PublicShopAdvisor;
  phase: Phase;
  callState: ShopCallState;
  assistantLiveState: AssistantLiveState | null;
  agentSpeaking: boolean;
  micLevel: number;
  muted: boolean;
  audioBlocked: boolean;
  secondsLeft: number;
  retryWait: number;
  latestCaption: LiveCaptionTurn | null;
  onStartCall: () => void;
  onRetry: () => void;
  onToggleMute: () => void;
  onHangUp: () => void;
  onEnableAudio: () => void;
  children?: React.ReactNode;
}

export function HostedCallOrb({
  t,
  advisor,
  phase,
  callState,
  assistantLiveState,
  agentSpeaking,
  micLevel,
  muted,
  audioBlocked,
  secondsLeft,
  retryWait,
  latestCaption,
  onStartCall,
  onRetry,
  onToggleMute,
  onHangUp,
  onEnableAudio,
  children,
}: HostedCallOrbProps) {
  const inCall = phase.kind === "in_call";

  return (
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
            {latestCaption.role === "assistant"
              ? advisor.name
              : t("voice.shopPublic.start", "You")}
          </span>
          <span>{latestCaption.text}</span>
        </div>
      )}

      {/* In-call product cards slot */}
      {children}

      {audioBlocked && inCall && (
        <Button type="button" variant="outline" size="sm" onClick={onEnableAudio}>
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
            onClick={onStartCall}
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
            onClick={onRetry}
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
              onClick={onToggleMute}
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
              onClick={onHangUp}
              aria-label={t("voice.shopPublic.hangUp", "End call")}
            >
              <PhoneOff className="w-6 h-6" />
            </Button>
          </>
        )}
      </div>
    </>
  );
}
