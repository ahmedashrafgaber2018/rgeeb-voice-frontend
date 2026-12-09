"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useTranslation } from "react-i18next";
import { Sparkles, MessageSquare } from "lucide-react";
import { Skeleton, cn } from "@ahmedashrafgaber2018/ui";

const BarChartComponent = dynamic(
  () => import("@/components/charts/Charts").then((m) => m.BarChartComponent),
  { ssr: false, loading: () => <Skeleton className="h-56 w-full rounded-xl" /> },
);

export interface TopIntentsCardProps {
  intents: Array<{ intent: string; count: number }>;
  className?: string;
}

export function TopIntentsCard({ intents, className }: TopIntentsCardProps) {
  const { t } = useTranslation();

  const chartData = intents.map((item) => ({
    name: item.intent || t("common.other", "Other"),
    count: item.count,
  }));

  if (intents.length === 0) {
    return (
      <div
        className={cn(
          "rounded-2xl border border-border bg-card p-6 space-y-4 shadow-xs",
          className,
        )}
      >
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-primary" />
          <h3 className="font-bold text-base text-foreground">
            {t("voice.overview.topIntents", "Top Caller Intents")}
          </h3>
        </div>
        <div className="py-12 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
          {t("voice.overview.noIntents", "No intent data recorded yet")}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("rounded-2xl overflow-hidden shadow-xs", className)}>
      <BarChartComponent
        title={t("voice.overview.topIntents", "Top Caller Intents")}
        data={chartData}
        bars={[
          {
            key: "count",
            name: t("voice.overview.calls", "Calls"),
            color: "var(--chart-1)",
          },
        ]}
        height={260}
      />
    </div>
  );
}
