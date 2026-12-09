"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Calendar, ChevronDown } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ahmedashrafgaber2018/ui";
import type { VoiceUsagePeriod } from "@/types/voice";
import { isAr } from "@/lib/i18n";
import { cn, resolveDateLocale } from "@ahmedashrafgaber2018/ui";

export interface UsagePeriodPickerProps {
  period: VoiceUsagePeriod;
  onChange: (period: VoiceUsagePeriod) => void;
  className?: string;
}

export function UsagePeriodPicker({ period, onChange, className }: UsagePeriodPickerProps) {
  const { t, i18n } = useTranslation();
  const isArabic = isAr(i18n);

  // Generate options: "current" + past 6 calendar months
  const periodOptions = React.useMemo(() => {
    const list: Array<{ value: VoiceUsagePeriod; label: string }> = [
      {
        value: "current",
        label: t("voice.usage.current", "Current Period"),
      },
    ];

    const date = new Date();
    // Start from current month and go back 6 months
    for (let i = 0; i < 6; i++) {
      const year = date.getFullYear();
      const month = date.getMonth() + 1;
      const monthStr = month < 10 ? `0${month}` : `${month}`;
      const val = `${year}-${monthStr}` as VoiceUsagePeriod;

      const label = date.toLocaleDateString(resolveDateLocale(isArabic), {
        month: "long",
        year: "numeric",
      });

      // Don't duplicate if already listed or add as historical option
      list.push({ value: val, label });

      // Move to previous month
      date.setMonth(date.getMonth() - 1);
    }

    return list;
  }, [t, isArabic]);

  return (
    <div className={cn("inline-flex items-center gap-2", className)}>
      <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
      <Select value={period} onValueChange={(val) => onChange(val as VoiceUsagePeriod)}>
        <SelectTrigger className="h-9 min-w-[180px] text-xs font-medium bg-card">
          <SelectValue placeholder={t("voice.usage.period", "Billing Period")} />
        </SelectTrigger>
        <SelectContent>
          {periodOptions.map((opt) => (
            <SelectItem key={opt.value} value={opt.value} className="text-xs">
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
