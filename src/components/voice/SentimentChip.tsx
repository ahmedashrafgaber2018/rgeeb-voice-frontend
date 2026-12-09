"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Smile, Meh, Frown, Minus } from "lucide-react";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface SentimentChipProps {
  value: number | null;
  className?: string;
}

export function SentimentChip({ value, className }: SentimentChipProps) {
  const { t } = useTranslation();

  if (value === null || value === undefined) {
    return (
      <span
        className={cn("inline-flex items-center gap-1 text-xs text-muted-foreground", className)}
      >
        <Minus className="w-3.5 h-3.5" />
        <span>{t("common.unknown", "N/A")}</span>
      </span>
    );
  }

  let label = t("voice.calls.sentiment.neutral", "Neutral");
  let toneClass = "bg-muted text-muted-foreground border-border";
  let Icon = Meh;

  if (value > 0.3) {
    label = t("voice.calls.sentiment.positive", "Positive");
    toneClass = "bg-status-success/10 text-status-success border-status-success/20";
    Icon = Smile;
  } else if (value < -0.3) {
    label = t("voice.calls.sentiment.negative", "Negative");
    toneClass = "bg-destructive/10 text-destructive border-destructive/20";
    Icon = Frown;
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border",
        toneClass,
        className,
      )}
      aria-label={`Sentiment: ${label}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}
