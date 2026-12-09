"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { PieChart as PieChartIcon, Sparkles } from "lucide-react";
import { Badge } from "@ahmedashrafgaber2018/ui";
import { OutcomeChip } from "@/components/voice/OutcomeChip";
import type { VoiceCallOutcome, VoiceUsage } from "@/types/voice";

export interface UsageBreakdownGridProps {
  byOutcome?: VoiceUsage["by_outcome"];
  byIntent?: VoiceUsage["by_intent"];
}

export function UsageBreakdownGrid({ byOutcome, byIntent }: UsageBreakdownGridProps) {
  const { t } = useTranslation();

  const outcomeEntries = Object.entries(byOutcome || {}) as Array<[VoiceCallOutcome, number]>;
  const totalCallsInPeriod = outcomeEntries.reduce((sum, [, count]) => sum + count, 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Calls by Outcome */}
      <div className="p-6 rounded-2xl border border-border bg-card space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PieChartIcon className="w-4 h-4 text-primary" />
            <h3 className="font-bold text-sm text-foreground">
              {t("voice.usage.byOutcome", "Calls by Outcome")}
            </h3>
          </div>
          <span className="text-xs text-muted-foreground">
            {totalCallsInPeriod} {t("voice.calls.title", "Calls")}
          </span>
        </div>

        <div className="space-y-3 pt-2">
          {outcomeEntries.length === 0 ? (
            <p className="text-xs text-muted-foreground py-8 text-center">
              {t("voice.calls.noCalls", "No calls recorded")}
            </p>
          ) : (
            outcomeEntries.map(([outcome, count]) => {
              const pct =
                totalCallsInPeriod > 0 ? Math.round((count / totalCallsInPeriod) * 100) : 0;

              return (
                <div key={outcome} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <OutcomeChip outcome={outcome} />
                    <span className="font-mono text-muted-foreground">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-muted/60 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary transition-all duration-300 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Calls by Intent */}
      <div className="p-6 rounded-2xl border border-border bg-card space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <h3 className="font-bold text-sm text-foreground">
              {t("voice.usage.byIntent", "Calls by Intent")}
            </h3>
          </div>
          <span className="text-xs text-muted-foreground">
            {byIntent?.length || 0} {t("voice.usage.intents", "Intents")}
          </span>
        </div>

        <div className="space-y-3 pt-2">
          {!byIntent || byIntent.length === 0 ? (
            <p className="text-xs text-muted-foreground py-8 text-center">
              {t("voice.calls.noCalls", "No calls recorded")}
            </p>
          ) : (
            byIntent.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2.5 rounded-xl border border-border/60 bg-muted/20 text-xs"
              >
                <span className="font-medium font-mono text-foreground" dir="auto">
                  {item.intent}
                </span>
                <Badge variant="outline" className="font-mono text-xs">
                  {item.count} {t("voice.calls.title", "calls")}
                </Badge>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
