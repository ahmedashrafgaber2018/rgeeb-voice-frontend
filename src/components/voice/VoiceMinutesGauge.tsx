"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Clock, AlertTriangle, Sparkles, CheckCircle2 } from "lucide-react";
import { Progress } from "@ahmedashrafgaber2018/ui";
import { gaugeStatus, gaugeTone } from "@/lib/voice/gaugeMath";
import { formatDateTime, formatMinutes, voiceLocale } from "@/lib/voice/format";
import { toneClasses } from "@/components/voice/tones";
import { isAr } from "@/lib/i18n";
import type { IsoDateTime } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface VoiceMinutesGaugeProps {
  minutesUsed: number;
  minutesIncluded: number;
  minutesLeft: number;
  overageMinutes: number;
  overageAllowed: boolean;
  projected?: number;
  periodEnd: IsoDateTime;
  size?: "sm" | "lg";
  className?: string;
}

export function VoiceMinutesGauge({
  minutesUsed,
  minutesIncluded,
  minutesLeft,
  overageMinutes,
  overageAllowed,
  projected,
  periodEnd,
  size = "lg",
  className,
}: VoiceMinutesGaugeProps) {
  const { t, i18n } = useTranslation();
  const isArabic = isAr(i18n);

  const status = gaugeStatus(minutesUsed, minutesIncluded, overageAllowed);
  const tone = gaugeTone(status);

  const percentage =
    minutesIncluded > 0 ? Math.min(100, Math.round((minutesUsed / minutesIncluded) * 100)) : 100;

  const formattedUsed = minutesUsed.toLocaleString(voiceLocale(isArabic));
  const formattedIncluded = minutesIncluded.toLocaleString(voiceLocale(isArabic));
  const formattedLeft = minutesLeft.toLocaleString(voiceLocale(isArabic));

  const renewsDate = formatDateTime(periodEnd, isArabic ? "ar-SA" : "en-US");

  if (size === "sm") {
    return (
      <div className={cn("space-y-1.5", className)}>
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-foreground">
            {formattedUsed} / {formattedIncluded} {t("voice.usage.minutes", "mins")}
          </span>
          <span className="text-muted-foreground">{percentage}%</span>
        </div>
        <Progress
          value={percentage}
          className="h-2"
          role="meter"
          aria-valuenow={minutesUsed}
          aria-valuemin={0}
          aria-valuemax={minutesIncluded}
          aria-label={t("voice.overview.minutesUsed", "Minutes used")}
        />
      </div>
    );
  }

  return (
    <div
      className={cn("p-6 rounded-2xl border border-border bg-card space-y-5 shadow-xs", className)}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center border",
              toneClasses(tone),
            )}
          >
            <Clock className="w-4 h-4 shrink-0" />
          </div>
          <div>
            <h3 className="font-bold text-base text-foreground">
              {t("voice.overview.minutesUsed", "Minutes Quota")}
            </h3>
            <p className="text-xs text-muted-foreground">
              {t("voice.overview.renewsOn", "Renews on {{date}}", {
                date: renewsDate,
              })}
            </p>
          </div>
        </div>

        <div
          className={cn(
            "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border self-start sm:self-auto",
            toneClasses(tone),
          )}
        >
          {status === "ok" && <CheckCircle2 className="w-3.5 h-3.5" />}
          {(status === "warn" || status === "danger" || status === "exhausted") && (
            <AlertTriangle className="w-3.5 h-3.5" />
          )}
          {status === "overage" && <Sparkles className="w-3.5 h-3.5" />}
          <span>
            {status === "ok" &&
              t("voice.overview.minutesLeft", "{{left}} mins left", { left: formattedLeft })}
            {status === "warn" &&
              t("voice.overview.minutesLeft", "{{left}} mins left", { left: formattedLeft })}
            {status === "danger" &&
              t("voice.overview.minutesLeft", "{{left}} mins left", { left: formattedLeft })}
            {status === "overage" &&
              t("voice.overview.overage", "Overage: +{{mins}} mins", {
                mins: overageMinutes,
              })}
            {status === "exhausted" && t("voice.banner.noMinutes", "Quota exhausted")}
          </span>
        </div>
      </div>

      {/* Numerical display */}
      <div className="flex items-baseline gap-2">
        <span className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
          {formattedUsed}
        </span>
        <span className="text-muted-foreground text-sm font-medium">
          / {formattedIncluded} {t("voice.usage.minutes", "minutes included")}
        </span>
        <span className="ms-auto text-sm font-bold text-foreground">{percentage}%</span>
      </div>

      {/* Meter */}
      <Progress
        value={percentage}
        className={cn("h-3 rounded-full")}
        role="meter"
        aria-valuenow={minutesUsed}
        aria-valuemin={0}
        aria-valuemax={minutesIncluded}
        aria-label={t("voice.overview.minutesUsed", "Minutes used")}
      />

      {/* Projections footer */}
      {projected !== undefined && minutesUsed > 0 && (
        <div className="flex flex-wrap items-center justify-between text-xs text-muted-foreground pt-1 border-t border-border">
          <span>
            {t("voice.overview.projected", "Projected for end of period:")}{" "}
            <strong className="text-foreground">
              {projected.toLocaleString(voiceLocale(isArabic))} {t("voice.usage.minutes", "mins")}
            </strong>
          </span>

          {projected > minutesIncluded && (
            <span className="text-status-warning font-medium">
              +{projected - minutesIncluded} mins above quota
            </span>
          )}
        </div>
      )}
    </div>
  );
}
