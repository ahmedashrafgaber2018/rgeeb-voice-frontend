"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { X, Filter, User, CheckCircle2, RotateCcw } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Switch } from "@ahmedashrafgaber2018/ui";
import { Label } from "@ahmedashrafgaber2018/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ahmedashrafgaber2018/ui";
import { Input } from "@ahmedashrafgaber2018/ui";
import type { VoiceCallsQuery, VoiceCallOutcome, VoiceAgent } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";
import { voiceBoundaryToDate, voiceDayEnd, voiceDayStart } from "@/lib/voice/format";

export interface CallsFiltersProps {
  filters: VoiceCallsQuery;
  onFiltersChange: (next: VoiceCallsQuery) => void;
  agents?: VoiceAgent[];
  className?: string;
}

const OUTCOMES: VoiceCallOutcome[] = [
  "answered",
  "abandoned",
  "error",
  "quota",
  "suspended",
  "handoff",
];

export function CallsFilters({
  filters,
  onFiltersChange,
  agents = [],
  className,
}: CallsFiltersProps) {
  const { t } = useTranslation();

  const toDateInput = (iso?: string) => {
    const d = voiceBoundaryToDate(iso);
    if (!d) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const handleFromInput = (val: string) => {
    const next = { ...filters, page: 1 };
    if (!val) delete next.from;
    else next.from = voiceDayStart(new Date(`${val}T00:00:00`));
    onFiltersChange(next);
  };

  const handleToInput = (val: string) => {
    const next = { ...filters, page: 1 };
    if (!val) delete next.to;
    else next.to = voiceDayEnd(new Date(`${val}T00:00:00`));
    onFiltersChange(next);
  };

  const handleAgentChange = (value: string) => {
    const next = { ...filters };
    if (value === "all") {
      delete next.agent_id;
    } else {
      next.agent_id = value;
    }
    next.page = 1;
    onFiltersChange(next);
  };

  const handleOutcomeChange = (value: string) => {
    const next = { ...filters };
    if (value === "all") {
      delete next.outcome;
    } else {
      next.outcome = value as VoiceCallOutcome;
    }
    next.page = 1;
    onFiltersChange(next);
  };

  const handleFollowupToggle = (checked: boolean) => {
    const next = { ...filters };
    if (checked) {
      next.needs_followup = true;
    } else {
      delete next.needs_followup;
    }
    next.page = 1;
    onFiltersChange(next);
  };

  const hasActiveFilters = Boolean(
    filters.agent_id || filters.outcome || filters.needs_followup || filters.from || filters.to,
  );

  const handleReset = () => {
    onFiltersChange({
      page: 1,
      per_page: filters.per_page,
    });
  };

  /** One-click ranges; the active one is derived from the current from/to values. */
  const presets = React.useMemo(() => {
    const today = new Date();
    const daysAgo = (n: number) => {
      const d = new Date(today);
      d.setDate(d.getDate() - n);
      return d;
    };
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    return [
      { id: "today", label: t("voice.calls.presets.today", "Today"), from: today, to: today },
      { id: "7d", label: t("voice.calls.presets.last7", "7 days"), from: daysAgo(6), to: today },
      {
        id: "30d",
        label: t("voice.calls.presets.last30", "30 days"),
        from: daysAgo(29),
        to: today,
      },
      {
        id: "month",
        label: t("voice.calls.presets.thisMonth", "This month"),
        from: monthStart,
        to: today,
      },
    ].map((p) => ({ ...p, fromValue: voiceDayStart(p.from), toValue: voiceDayEnd(p.to) }));
  }, [t]);

  const applyPreset = (fromValue: string, toValue: string) => {
    onFiltersChange({ ...filters, from: fromValue, to: toValue, page: 1 });
  };

  return (
    <div
      className={cn(
        "p-4 rounded-2xl border border-border bg-card/60 backdrop-blur-xs space-y-3 shadow-2xs",
        className,
      )}
    >
      <div
        className="flex flex-wrap items-center gap-1.5"
        role="group"
        aria-label={t("voice.calls.filters.range", "Date Range")}
      >
        {presets.map((p) => {
          const active = filters.from === p.fromValue && filters.to === p.toValue;
          return (
            <Button
              key={p.id}
              type="button"
              size="sm"
              variant="outline"
              aria-pressed={active}
              onClick={() => applyPreset(p.fromValue, p.toValue)}
              className={cn(
                "h-7 rounded-full px-3 text-xs",
                active && "border-primary/50 bg-primary/10 font-semibold text-primary",
              )}
            >
              {p.label}
            </Button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {/* Date Range Inputs (native, no rsuite dependency) */}
        <div className="flex items-center gap-2">
          <Input
            type="date"
            aria-label={t("voice.calls.filters.from", "From date")}
            value={toDateInput(filters.from)}
            onChange={(e) => handleFromInput(e.target.value)}
            className="h-9 w-36 text-xs"
          />
          <span className="text-xs text-muted-foreground">–</span>
          <Input
            type="date"
            aria-label={t("voice.calls.filters.to", "To date")}
            value={toDateInput(filters.to)}
            onChange={(e) => handleToInput(e.target.value)}
            className="h-9 w-36 text-xs"
          />
        </div>

        {/* Agent Filter */}
        <div className="w-full sm:w-48">
          <Select value={filters.agent_id || "all"} onValueChange={handleAgentChange}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder={t("voice.calls.filters.agent", "All Agents")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("voice.calls.filters.agent", "All Agents")}</SelectItem>
              {(Array.isArray(agents) ? agents : []).map((agent) => (
                <SelectItem key={agent.agent_id} value={agent.agent_id}>
                  {agent.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Outcome Filter */}
        <div className="w-full sm:w-44">
          <Select value={filters.outcome || "all"} onValueChange={handleOutcomeChange}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder={t("voice.calls.filters.outcome", "All Outcomes")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {t("voice.calls.filters.outcome", "All Outcomes")}
              </SelectItem>
              {OUTCOMES.map((outcome) => (
                <SelectItem key={outcome} value={outcome}>
                  {t(`voice.calls.outcome.${outcome}`, outcome)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Follow-up Switch */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-background/50">
          <Switch
            id="calls-followup-toggle"
            checked={Boolean(filters.needs_followup)}
            onCheckedChange={handleFollowupToggle}
          />
          <Label htmlFor="calls-followup-toggle" className="text-xs font-medium cursor-pointer">
            {t("voice.calls.filters.followup", "Needs Follow-up")}
          </Label>
        </div>

        {/* Reset button */}
        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1.5 ms-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t("common.reset", "Reset")}</span>
          </Button>
        )}
      </div>
    </div>
  );
}
