"use client";

import * as React from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { PhoneCall, CheckCircle2, Clock, Bell, ArrowUpRight } from "lucide-react";
import { formatCallDuration, voiceLocale } from "@/lib/voice/format";
import { toRiyadhISODate } from "@/lib/utilities/date";
import { isAr } from "@/lib/i18n";
import type { VoiceUsage } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface VoiceKpiRowProps {
  usage: VoiceUsage;
  needsFollowupCount?: number;
  className?: string;
}

type KpiTone = "primary" | "success" | "neutral" | "attention";

const TONE_CLASSES: Record<KpiTone, string> = {
  primary: "text-primary bg-primary/10 border-primary/20",
  success: "text-status-success bg-status-success/10 border-status-success/20",
  neutral: "text-muted-foreground bg-muted border-border",
  attention: "text-primary bg-primary/15 border-primary/30",
};

/** Calls recorded for today's date in the tenant timezone (0 when today has no entry yet). */
export function callsForToday(usage: VoiceUsage, now: Date = new Date()): number {
  const today = toRiyadhISODate(now);
  const entry = (usage.daily ?? []).find((d) => (d.day ?? d.date ?? "").slice(0, 10) === today);
  return entry ? entry.calls : 0;
}

export function VoiceKpiRow({ usage, needsFollowupCount = 0, className }: VoiceKpiRowProps) {
  const { t, i18n } = useTranslation();
  const isArabic = isAr(i18n);
  const locale = voiceLocale(isArabic);

  // The last `daily` entry is not necessarily today (no calls today → no entry), so match by date.
  const callsToday = callsForToday(usage);

  const totalCalls = Object.values(usage.by_outcome).reduce((acc, val) => acc + (val || 0), 0);
  const answeredCalls = usage.by_outcome.answered || 0;
  const answeredRate = totalCalls > 0 ? Math.round((answeredCalls / totalCalls) * 100) : 0;

  const totalMinutes = usage.minutes_used || 0;
  const avgSeconds = totalCalls > 0 ? Math.round((totalMinutes * 60) / totalCalls) : 0;

  const kpis: Array<{
    id: string;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    value: string;
    tone: KpiTone;
    href?: string;
  }> = [
    {
      id: "calls-today",
      icon: PhoneCall,
      label: t("voice.overview.callsToday", "Calls Today"),
      value: callsToday.toLocaleString(locale),
      tone: "primary",
      href: "/dashboard/calls",
    },
    {
      id: "answered-rate",
      icon: CheckCircle2,
      label: t("voice.overview.answeredRate", "Answered Rate"),
      value: `${answeredRate.toLocaleString(locale)}%`,
      tone: totalCalls > 0 ? "success" : "neutral",
    },
    {
      id: "avg-duration",
      icon: Clock,
      label: t("voice.overview.avgDuration", "Avg. Duration"),
      value: formatCallDuration(avgSeconds),
      tone: "neutral",
    },
    {
      id: "needs-followup",
      icon: Bell,
      label: t("voice.overview.needsFollowup", "Needs Follow-up"),
      value: needsFollowupCount.toLocaleString(locale),
      tone: needsFollowupCount > 0 ? "attention" : "neutral",
      href: "/dashboard/inbox",
    },
  ];

  return (
    <div className={cn("grid grid-cols-2 gap-4 lg:grid-cols-4", className)}>
      {kpis.map((kpi) => {
        const Icon = kpi.icon;
        const body = (
          <>
            <div
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
                TONE_CLASSES[kpi.tone],
              )}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block truncate text-xs font-medium text-muted-foreground">
                {kpi.label}
              </span>
              <span className="mt-0.5 block text-lg font-bold text-foreground sm:text-xl" dir="ltr">
                {kpi.value}
              </span>
            </div>
            {kpi.href && (
              <ArrowUpRight className="h-4 w-4 shrink-0 self-start text-muted-foreground/50 transition-colors group-hover:text-primary rtl:-scale-x-100" />
            )}
          </>
        );
        const cardClass =
          "group flex items-center gap-3.5 rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5";

        return kpi.href ? (
          <Link
            key={kpi.id}
            href={kpi.href}
            data-testid={`kpi-${kpi.id}`}
            className={cn(
              cardClass,
              "transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            )}
          >
            {body}
          </Link>
        ) : (
          <div key={kpi.id} data-testid={`kpi-${kpi.id}`} className={cardClass}>
            {body}
          </div>
        );
      })}
    </div>
  );
}
