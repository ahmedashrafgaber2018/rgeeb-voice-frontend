"use client";

import * as React from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { ArrowRight, Phone, PhoneCall } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import { Skeleton } from "@ahmedashrafgaber2018/ui";
import { OutcomeChip } from "@/components/voice/OutcomeChip";
import { formatCallDuration, formatDateTime } from "@/lib/voice/format";
import { formatRelativeAge } from "@/lib/voice/inbox";
import type { VoiceCallRow } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface RecentCallsCardProps {
  calls: VoiceCallRow[];
  isLoading?: boolean;
  className?: string;
}

export function RecentCallsCard({ calls, isLoading = false, className }: RecentCallsCardProps) {
  const { t, i18n } = useTranslation();

  return (
    <div
      className={cn(
        "space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6",
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-foreground">
            {t("voice.overview.recentCalls", "Recent Calls")}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t("voice.overview.recentCallsHint", "Latest incoming and test calls")}
          </p>
        </div>

        <Button variant="ghost" size="sm" asChild className="gap-1.5 text-xs">
          <Link href="/dashboard/calls">
            <span>{t("common.viewAll", "View all")}</span>
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3" data-testid="recent-calls-loading">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3 px-2 py-1.5">
              <Skeleton className="h-8 w-8 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-1/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          ))}
        </div>
      ) : calls.length === 0 ? (
        <div className="space-y-2 rounded-xl border border-dashed py-8 text-center">
          <PhoneCall className="mx-auto h-8 w-8 text-muted-foreground/60" />
          <p className="text-xs text-muted-foreground">
            {t("voice.overview.noCalls", "No calls recorded yet")}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {calls.slice(0, 5).map((call) => (
            <Link
              key={call.id}
              href={`/dashboard/calls/${call.id}`}
              className="group flex cursor-pointer items-center justify-between rounded-lg px-2 py-3 transition-colors hover:bg-muted/40"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                  <Phone className="h-3.5 w-3.5" />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-xs font-semibold text-foreground">
                      {call.agent_name || t("voice.agents.agent", "Voice Agent")}
                    </span>
                    <span className="text-[11px] text-muted-foreground" dir="ltr">
                      {formatCallDuration(call.seconds)}
                    </span>
                    {call.intent && (
                      <Badge variant="secondary" className="hidden text-[10px] sm:inline-flex">
                        {call.intent}
                      </Badge>
                    )}
                  </div>
                  <span
                    className="block truncate text-[11px] text-muted-foreground/80"
                    title={formatDateTime(call.started_at, i18n.language)}
                  >
                    {formatRelativeAge(call.started_at, i18n.language)}
                  </span>
                </div>
              </div>

              <div className="ms-2 shrink-0">
                <OutcomeChip outcome={call.outcome} source={call.source} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
