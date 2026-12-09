"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { TrendingUp } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { isAr } from "@/lib/i18n";

export interface DailyUsagePoint {
  day: string;
  minutes: number;
  calls: number;
}

export interface DailyUsageChartProps {
  data: DailyUsagePoint[];
}

export function DailyUsageChart({ data }: DailyUsageChartProps) {
  const { t, i18n } = useTranslation();
  const isArabic = isAr(i18n);

  return (
    <div className="p-6 rounded-2xl border border-border bg-card space-y-5 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-primary" />
          <h3 className="font-bold text-base text-foreground">
            {t("voice.usage.daily", "Daily Minutes & Calls")}
          </h3>
        </div>
        <span className="text-xs text-muted-foreground">
          {t("voice.usage.daysRecorded", {
            count: data.length,
            defaultValue: `${data.length} days recorded`,
          })}
        </span>
      </div>

      {data.length === 0 ? (
        <div className="py-16 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
          {t("voice.usage.noData", "No daily consumption data recorded for this period.")}
        </div>
      ) : (
        <div className="h-72 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 11 }}
                stroke="currentColor"
                className="text-muted-foreground"
                reversed={isArabic}
              />
              <YAxis
                tick={{ fontSize: 11 }}
                stroke="currentColor"
                className="text-muted-foreground"
                orientation={isArabic ? "right" : "left"}
              />
              <Tooltip
                cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                contentStyle={{
                  backgroundColor: "var(--card)",
                  borderColor: "var(--border)",
                  color: "var(--card-foreground)",
                  borderRadius: "12px",
                  fontSize: "12px",
                  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
                }}
                itemStyle={{
                  color: "var(--card-foreground)",
                }}
                labelStyle={{
                  color: "var(--muted-foreground)",
                  fontWeight: 600,
                }}
              />
              <Bar
                dataKey="minutes"
                name={t("voice.usage.minutes", "Minutes")}
                fill="var(--chart-1)"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="calls"
                name={t("voice.usage.calls", "Calls")}
                fill="var(--chart-2)"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
