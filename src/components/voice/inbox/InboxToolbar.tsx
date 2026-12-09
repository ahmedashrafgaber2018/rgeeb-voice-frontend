"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Filter, Search, UserRound, X } from "lucide-react";
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@ahmedashrafgaber2018/ui";
import type { InboxFilters, inboxFilterOptions } from "@/lib/voice/inbox";

export type InboxFilterOptions = ReturnType<typeof inboxFilterOptions>;

export interface InboxToolbarProps {
  activeTab: "open" | "done";
  onTabChange: (tab: "open" | "done") => void;
  openCount: number;
  doneCount: number;
  myId: number | null;
  onlyMine: boolean;
  onToggleOnlyMine: () => void;
  search: string;
  onSearchChange: (value: string) => void;
  searchRef: React.RefObject<HTMLInputElement | null>;
  filters: InboxFilters;
  options: InboxFilterOptions;
  onFilterChange: <K extends keyof InboxFilters>(key: K, value: InboxFilters[K]) => void;
  hasAnyFilter: boolean;
  onClearAllFilters: () => void;
  shownCount: number;
  totalFromServer: number;
}

export function InboxToolbar({
  activeTab,
  onTabChange,
  openCount,
  doneCount,
  myId,
  onlyMine,
  onToggleOnlyMine,
  search,
  onSearchChange,
  searchRef,
  filters,
  options,
  onFilterChange,
  hasAnyFilter,
  onClearAllFilters,
  shownCount,
  totalFromServer,
}: InboxToolbarProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-3">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <Tabs value={activeTab} onValueChange={(val) => onTabChange(val as "open" | "done")}>
          <TabsList className="h-9">
            <TabsTrigger value="open" className="gap-1.5 text-xs">
              <span>{t("voice.inbox.open", "Open")}</span>
              <span className="rounded-full bg-primary/15 px-1.5 text-[10px] font-bold text-primary">
                {openCount}
              </span>
            </TabsTrigger>
            <TabsTrigger value="done" className="gap-1.5 text-xs">
              <span>{t("voice.inbox.done", "Done")}</span>
              <span className="rounded-full bg-muted px-1.5 text-[10px] font-bold text-muted-foreground">
                {doneCount}
              </span>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          {myId !== null && (
            <Button
              type="button"
              size="sm"
              variant={onlyMine ? "default" : "outline"}
              aria-pressed={onlyMine}
              onClick={onToggleOnlyMine}
              className="h-9 shrink-0 gap-1.5 text-xs"
            >
              <UserRound className="h-3.5 w-3.5" />
              <span>{t("voice.inbox.assignedToMe", "Assigned to me")}</span>
            </Button>
          )}
          <div className="relative w-full sm:w-64">
            <Search className="absolute start-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              ref={searchRef}
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t("voice.inbox.searchPlaceholder", "Search summary, phone, intent...")}
              className="h-9 ps-9 text-xs"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
          <Filter className="h-3.5 w-3.5" />
          {t("voice.inbox.filters.label", "Filters")}
        </span>

        <Select
          value={filters.period}
          onValueChange={(v) => onFilterChange("period", v as InboxFilters["period"])}
        >
          <SelectTrigger
            className="h-8 w-[130px] text-xs"
            aria-label={t("voice.inbox.filters.period", "Period")}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">
              {t("voice.inbox.filters.anyTime", "Any time")}
            </SelectItem>
            <SelectItem value="today" className="text-xs">
              {t("voice.inbox.filters.today", "Today")}
            </SelectItem>
            <SelectItem value="7d" className="text-xs">
              {t("voice.inbox.filters.last7", "Last 7 days")}
            </SelectItem>
            <SelectItem value="30d" className="text-xs">
              {t("voice.inbox.filters.last30", "Last 30 days")}
            </SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filters.sentiment}
          onValueChange={(v) => onFilterChange("sentiment", v as InboxFilters["sentiment"])}
        >
          <SelectTrigger
            className="h-8 w-[140px] text-xs"
            aria-label={t("voice.inbox.filters.sentiment", "Sentiment")}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">
              {t("voice.inbox.filters.anySentiment", "Any sentiment")}
            </SelectItem>
            <SelectItem value="negative" className="text-xs">
              {t("voice.calls.sentiment.negative", "Negative")}
            </SelectItem>
            <SelectItem value="neutral" className="text-xs">
              {t("voice.calls.sentiment.neutral", "Neutral")}
            </SelectItem>
            <SelectItem value="positive" className="text-xs">
              {t("voice.calls.sentiment.positive", "Positive")}
            </SelectItem>
          </SelectContent>
        </Select>

        {options.intents.length > 0 && (
          <Select value={filters.intent} onValueChange={(v) => onFilterChange("intent", v)}>
            <SelectTrigger
              className="h-8 w-[140px] text-xs"
              aria-label={t("voice.inbox.filters.intent", "Intent")}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">
                {t("voice.inbox.filters.anyIntent", "Any intent")}
              </SelectItem>
              {options.intents.map((intent) => (
                <SelectItem key={intent} value={intent} className="text-xs">
                  {intent}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {options.agents.length > 1 && (
          <Select value={filters.agentId} onValueChange={(v) => onFilterChange("agentId", v)}>
            <SelectTrigger
              className="h-8 w-[150px] text-xs"
              aria-label={t("voice.inbox.filters.agent", "Agent")}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">
                {t("voice.inbox.filters.anyAgent", "All agents")}
              </SelectItem>
              {options.agents.map((a) => (
                <SelectItem key={a.id} value={a.id} className="text-xs">
                  {a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {hasAnyFilter && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-8 gap-1 text-xs text-muted-foreground"
            onClick={onClearAllFilters}
          >
            <X className="h-3.5 w-3.5" />
            {t("voice.inbox.filters.clear", "Clear filters")}
          </Button>
        )}

        {totalFromServer > shownCount && (
          <span className="ms-auto text-[11px] text-muted-foreground">
            {t("voice.inbox.showingLatest", {
              shown: shownCount,
              total: totalFromServer,
              defaultValue: `Showing the latest ${shownCount} of ${totalFromServer}`,
            })}
          </span>
        )}
      </div>
    </div>
  );
}
