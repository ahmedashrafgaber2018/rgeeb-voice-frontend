"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { AlarmClock, CheckCircle2, Inbox, Timer } from "lucide-react";
import { Card, Skeleton, cn } from "@ahmedashrafgaber2018/ui";
import { voiceLocale } from "@/lib/voice/format";
import type { computeInboxKpis } from "@/lib/voice/inbox";

export type InboxKpis = ReturnType<typeof computeInboxKpis>;

interface KpiTileProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
  tone?: "default" | "primary" | "danger" | "success";
}

function KpiTile({ icon: Icon, label, value, tone = "default" }: KpiTileProps) {
  return (
    <Card className="flex items-center gap-3 border-border/70 p-3.5 shadow-none">
      <div
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
          tone === "primary" && "bg-primary/10 text-primary",
          tone === "danger" && "bg-destructive/10 text-destructive",
          tone === "success" && "bg-status-success/10 text-status-success",
          tone === "default" && "bg-muted text-muted-foreground",
        )}
      >
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-[11px] font-medium text-muted-foreground">{label}</p>
        <div className="text-lg font-bold leading-tight text-foreground">{value}</div>
      </div>
    </Card>
  );
}

export interface InboxKpiStripProps {
  kpis: InboxKpis;
  isLoading: boolean;
}

export function InboxKpiStrip({ kpis, isLoading }: InboxKpiStripProps) {
  const { t, i18n } = useTranslation();
  const numberFmt = React.useMemo(
    () => new Intl.NumberFormat(voiceLocale(i18n.language)),
    [i18n.language],
  );

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiTile
        icon={Inbox}
        tone="primary"
        label={t("voice.inbox.kpi.open", "Open follow-ups")}
        value={isLoading ? <Skeleton className="h-6 w-10" /> : numberFmt.format(kpis.open)}
      />
      <KpiTile
        icon={AlarmClock}
        tone={kpis.overdue > 0 ? "danger" : "default"}
        label={t("voice.inbox.kpi.overdue", "Overdue (24h+)")}
        value={isLoading ? <Skeleton className="h-6 w-10" /> : numberFmt.format(kpis.overdue)}
      />
      <KpiTile
        icon={CheckCircle2}
        tone="success"
        label={t("voice.inbox.kpi.handledToday", "Handled today")}
        value={isLoading ? <Skeleton className="h-6 w-10" /> : numberFmt.format(kpis.handledToday)}
      />
      <KpiTile
        icon={Timer}
        label={t("voice.inbox.kpi.avgHandle", "Avg. time to handle")}
        value={
          isLoading ? (
            <Skeleton className="h-6 w-14" />
          ) : kpis.avgHandleHours === null ? (
            "—"
          ) : (
            t("voice.inbox.kpi.hours", {
              count: kpis.avgHandleHours,
              defaultValue: `${kpis.avgHandleHours}h`,
            })
          )
        }
      />
    </div>
  );
}
