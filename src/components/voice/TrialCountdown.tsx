"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Clock, Sparkles } from "lucide-react";
import { isAr } from "@/lib/i18n";
import { voiceLocale } from "@/lib/voice/format";
import type { VoiceTenant } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface TrialCountdownProps {
  tenant: VoiceTenant;
  className?: string;
}

export function TrialCountdown({ tenant, className }: TrialCountdownProps) {
  const { t, i18n } = useTranslation();
  const isArabic = isAr(i18n);

  if (tenant.plan !== "trial") return null;

  const periodEnd = new Date(tenant.period_end);
  const now = new Date();
  const msLeft = periodEnd.getTime() - now.getTime();
  const daysLeft = Math.max(0, Math.ceil(msLeft / (1000 * 60 * 60 * 24)));
  const minutesLeft = Math.max(0, (tenant.minutes_included || 0) - (tenant.minutes_used || 0));

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium",
        "bg-primary/10 text-primary border border-primary/25",
        className,
      )}
    >
      <Sparkles className="w-3.5 h-3.5 text-primary animate-pulse" />
      <span>
        {t("voice.trial.badge", {
          days: daysLeft.toLocaleString(voiceLocale(isArabic)),
          minutes: minutesLeft.toLocaleString(voiceLocale(isArabic)),
          defaultValue: `${daysLeft} days trial left (${minutesLeft} mins)`,
        })}
      </span>
    </div>
  );
}
