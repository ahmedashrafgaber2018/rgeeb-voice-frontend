"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import {
  AlarmClock,
  CheckCheck,
  CheckCircle2,
  Download,
  Filter,
  Inbox,
  Keyboard,
  RotateCcw,
  Search,
  SearchX,
  Timer,
  UserRound,
  X,
} from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Input } from "@ahmedashrafgaber2018/ui";
import { Tabs, TabsList, TabsTrigger } from "@ahmedashrafgaber2018/ui";
import { Card } from "@ahmedashrafgaber2018/ui";
import { Checkbox } from "@ahmedashrafgaber2018/ui";
import { Skeleton } from "@ahmedashrafgaber2018/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ahmedashrafgaber2018/ui";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@ahmedashrafgaber2018/ui";
import { InboxRow } from "@/components/voice/InboxRow";
import { InboxCallDrawer } from "@/components/voice/InboxCallDrawer";
import { AssigneeSelect, assigneeName } from "@/components/voice/AssigneeSelect";
import { useVoiceCalls, useVoiceMutations, useVoiceAssignees } from "@/services/voice/queries";
import { useVoicePermission } from "@/hooks/useVoicePermission";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@ahmedashrafgaber2018/ui";
import { voiceErrorMessage } from "@/services/voiceService";
import {
  DEFAULT_INBOX_FILTERS,
  activeFilterCount,
  computeInboxKpis,
  filterInbox,
  inboxFilterOptions,
  inboxToCsv,
  sortInbox,
  type InboxFilters,
} from "@/lib/voice/inbox";
import type { VoiceCallRow } from "@/types/voice";
import { voiceLocale } from "@/lib/voice/format";
import { toast } from "sonner";

const FILTERS_STORAGE_KEY = "voice.inbox.filters.v1";

interface PersistedInboxPrefs {
  filters: InboxFilters;
  onlyMine: boolean;
}

function loadPrefs(): PersistedInboxPrefs | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(FILTERS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedInboxPrefs>;
    return {
      filters: { ...DEFAULT_INBOX_FILTERS, ...(parsed.filters ?? {}) },
      onlyMine: Boolean(parsed.onlyMine),
    };
  } catch {
    return null;
  }
}

function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function KpiTile({
  icon: Icon,
  label,
  value,
  tone = "default",
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
  tone?: "default" | "primary" | "danger" | "success";
}) {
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

export function InboxView() {
  const { t, i18n } = useTranslation();
  const { canManage } = useVoicePermission();
  const { markHandled, updateCall } = useVoiceMutations();
  const { user } = useAuth();
  const myId = user?.id != null && Number.isFinite(Number(user.id)) ? Number(user.id) : null;
  const {
    data: assignees = [],
    isError: assigneesError,
    isLoading: assigneesLoading,
    fetchStatus: assigneesFetchStatus,
  } = useVoiceAssignees({ enabled: canManage });
  const assigneesUnavailable =
    assigneesError ||
    (!assigneesLoading && assigneesFetchStatus === "idle" && assignees.length === 0);

  const [activeTab, setActiveTab] = React.useState<"open" | "done">("open");
  const [search, setSearch] = React.useState("");
  const [onlyMine, setOnlyMine] = React.useState(false);
  const [filters, setFilters] = React.useState<InboxFilters>(DEFAULT_INBOX_FILTERS);
  const [prefsLoaded, setPrefsLoaded] = React.useState(false);
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [isBulkProcessing, setIsBulkProcessing] = React.useState(false);
  const [focusedIndex, setFocusedIndex] = React.useState<number>(-1);
  const [drawerCallId, setDrawerCallId] = React.useState<string | null>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);

  // Restore the last used filters (client only, avoids hydration mismatch).
  React.useEffect(() => {
    const saved = loadPrefs();
    if (saved) {
      setFilters(saved.filters);
      setOnlyMine(saved.onlyMine);
    }
    setPrefsLoaded(true);
  }, []);

  React.useEffect(() => {
    if (!prefsLoaded) return;
    try {
      window.localStorage.setItem(FILTERS_STORAGE_KEY, JSON.stringify({ filters, onlyMine }));
    } catch {
      // storage unavailable (private mode) — filters simply won't persist
    }
  }, [filters, onlyMine, prefsLoaded]);

  const {
    data: callsData,
    isLoading,
    refetch,
  } = useVoiceCalls({
    needs_followup: true,
    per_page: 100,
  });

  const calls = React.useMemo(() => callsData?.items ?? [], [callsData?.items]);
  const totalFromServer = callsData?.total ?? calls.length;

  const openCalls = React.useMemo(() => calls.filter((c) => !c.handled_at), [calls]);
  const doneCalls = React.useMemo(() => calls.filter((c) => !!c.handled_at), [calls]);
  const kpis = React.useMemo(() => computeInboxKpis(calls), [calls]);
  const options = React.useMemo(() => inboxFilterOptions(calls), [calls]);
  const filterCount = activeFilterCount(filters);

  const displayedList = React.useMemo(
    () =>
      sortInbox(
        filterInbox(activeTab === "open" ? openCalls : doneCalls, {
          ...filters,
          search,
          onlyMineId: onlyMine ? (myId ?? -1) : null,
        }),
      ),
    [activeTab, openCalls, doneCalls, filters, search, onlyMine, myId],
  );

  const drawerCall = React.useMemo(
    () => (drawerCallId ? (calls.find((c) => c.id === drawerCallId) ?? null) : null),
    [drawerCallId, calls],
  );

  // Keep the keyboard cursor inside the list bounds.
  React.useEffect(() => {
    setFocusedIndex((i) => (i >= displayedList.length ? displayedList.length - 1 : i));
  }, [displayedList.length]);

  const resetSelection = () => setSelectedIds(new Set());

  const handleToggleSelectAll = () => {
    if (selectedIds.size === displayedList.length) resetSelection();
    else setSelectedIds(new Set(displayedList.map((c) => c.id)));
  };

  const handleToggleSelectOne = React.useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const markOne = React.useCallback(
    async (call: VoiceCallRow, handled: boolean) => {
      try {
        await markHandled.mutateAsync({ callId: call.id, handled });
        await refetch();
      } catch (err) {
        toast.error(voiceErrorMessage(err, (k, d) => t(k, d)));
      }
    },
    [markHandled, refetch, t],
  );

  const assignOne = React.useCallback(
    async (call: VoiceCallRow, assigneeId: number | null) => {
      try {
        await updateCall.mutateAsync({ callId: call.id, input: { assignee_id: assigneeId } });
      } catch (err) {
        toast.error(voiceErrorMessage(err, (k, d) => t(k, d)));
      }
    },
    [updateCall, t],
  );

  const handleBulkMark = React.useCallback(
    async (handled: boolean) => {
      if (selectedIds.size === 0) return;
      try {
        setIsBulkProcessing(true);
        const ids = Array.from(selectedIds);
        for (const id of ids) {
          await markHandled.mutateAsync({ callId: id, handled });
        }
        resetSelection();
        toast.success(
          t("voice.inbox.bulkSuccess", {
            count: ids.length,
            defaultValue: `Marked ${ids.length} calls successfully.`,
          }),
        );
        refetch();
      } catch (err) {
        toast.error(voiceErrorMessage(err, (k, d) => t(k, d)));
      } finally {
        setIsBulkProcessing(false);
      }
    },
    [selectedIds, markHandled, refetch, t],
  );

  const handleBulkAssign = async (assigneeId: number | null) => {
    if (selectedIds.size === 0) return;
    try {
      setIsBulkProcessing(true);
      const ids = Array.from(selectedIds);
      for (const id of ids) {
        await updateCall.mutateAsync({ callId: id, input: { assignee_id: assigneeId } });
      }
      toast.success(
        t("voice.inbox.bulkAssigned", {
          count: ids.length,
          defaultValue: `Assigned ${ids.length} calls.`,
        }),
      );
      resetSelection();
    } catch (err) {
      toast.error(voiceErrorMessage(err, (k, d) => t(k, d)));
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const handleExport = (onlySelected: boolean) => {
    const rows = onlySelected ? displayedList.filter((c) => selectedIds.has(c.id)) : displayedList;
    if (rows.length === 0) return;
    const csv = inboxToCsv(rows, (id) => assigneeName(id, assignees) ?? "");
    downloadCsv(`voice-followups-${activeTab}-${new Date().toISOString().slice(0, 10)}.csv`, csv);
  };

  // Keyboard shortcuts: j/k move, x select, e mark handled, o/Enter quick view, / search, Esc clear.
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable ||
        target?.closest?.("[role='dialog'],[role='listbox']")
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const current = focusedIndex >= 0 ? displayedList[focusedIndex] : undefined;

      switch (e.key) {
        case "j":
        case "ArrowDown":
          if (displayedList.length === 0) return;
          e.preventDefault();
          setFocusedIndex((i) => Math.min(displayedList.length - 1, i + 1));
          break;
        case "k":
        case "ArrowUp":
          if (displayedList.length === 0) return;
          e.preventDefault();
          setFocusedIndex((i) => Math.max(0, i - 1));
          break;
        case "x":
          if (current) {
            e.preventDefault();
            handleToggleSelectOne(current.id);
          }
          break;
        case "e":
          if (!canManage) return;
          if (selectedIds.size > 0) {
            e.preventDefault();
            void handleBulkMark(activeTab === "open");
          } else if (current) {
            e.preventDefault();
            void markOne(current, !current.handled_at);
          }
          break;
        case "o":
        case "Enter":
          if (current) {
            e.preventDefault();
            setDrawerCallId(current.id);
          }
          break;
        case "/":
          e.preventDefault();
          searchRef.current?.focus();
          break;
        case "Escape":
          if (selectedIds.size > 0) resetSelection();
          break;
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    focusedIndex,
    displayedList,
    selectedIds,
    activeTab,
    canManage,
    handleBulkMark,
    handleToggleSelectOne,
    markOne,
  ]);

  const setFilter = <K extends keyof InboxFilters>(key: K, value: InboxFilters[K]) => {
    setFilters((f) => ({ ...f, [key]: value }));
    resetSelection();
  };

  const clearAllFilters = () => {
    setFilters(DEFAULT_INBOX_FILTERS);
    setSearch("");
    setOnlyMine(false);
    resetSelection();
  };

  const hasAnyFilter = filterCount > 0 || search.trim().length > 0 || onlyMine;
  const sourceListEmpty = (activeTab === "open" ? openCalls : doneCalls).length === 0;
  const numberFmt = new Intl.NumberFormat(voiceLocale(i18n.language));

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t("voice.inbox.title", "Follow-up Inbox")}
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            {t(
              "voice.inbox.subtitle",
              "Calls flagged by AI requiring human attention, customer callback, or ticket follow-up.",
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <TooltipProvider delayDuration={200}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-9 w-9 text-muted-foreground"
                  aria-label={t("voice.inbox.shortcuts.title", "Keyboard shortcuts")}
                >
                  <Keyboard className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-xs text-xs leading-relaxed">
                {t(
                  "voice.inbox.shortcuts.hint",
                  "J / K move • X select • E mark handled • O open • / search • Esc clear",
                )}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-9 gap-1.5 text-xs"
            onClick={() => handleExport(false)}
            disabled={displayedList.length === 0}
          >
            <Download className="h-3.5 w-3.5" />
            {t("voice.inbox.exportCsv", "Export CSV")}
          </Button>
        </div>
      </div>

      {/* KPI strip */}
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
          value={
            isLoading ? <Skeleton className="h-6 w-10" /> : numberFmt.format(kpis.handledToday)
          }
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

      {/* Toolbar: tabs, filters, search */}
      <div className="space-y-3">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <Tabs
            value={activeTab}
            onValueChange={(val) => {
              setActiveTab(val as "open" | "done");
              resetSelection();
              setFocusedIndex(-1);
            }}
          >
            <TabsList className="h-9">
              <TabsTrigger value="open" className="gap-1.5 text-xs">
                <span>{t("voice.inbox.open", "Open")}</span>
                <span className="rounded-full bg-primary/15 px-1.5 text-[10px] font-bold text-primary">
                  {openCalls.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="done" className="gap-1.5 text-xs">
                <span>{t("voice.inbox.done", "Done")}</span>
                <span className="rounded-full bg-muted px-1.5 text-[10px] font-bold text-muted-foreground">
                  {doneCalls.length}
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
                onClick={() => {
                  setOnlyMine((v) => !v);
                  resetSelection();
                }}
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
                onChange={(e) => setSearch(e.target.value)}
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
            onValueChange={(v) => setFilter("period", v as InboxFilters["period"])}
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
            onValueChange={(v) => setFilter("sentiment", v as InboxFilters["sentiment"])}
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
            <Select value={filters.intent} onValueChange={(v) => setFilter("intent", v)}>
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
            <Select value={filters.agentId} onValueChange={(v) => setFilter("agentId", v)}>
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
              onClick={clearAllFilters}
            >
              <X className="h-3.5 w-3.5" />
              {t("voice.inbox.filters.clear", "Clear filters")}
            </Button>
          )}

          {totalFromServer > calls.length && (
            <span className="ms-auto text-[11px] text-muted-foreground">
              {t("voice.inbox.showingLatest", {
                shown: calls.length,
                total: totalFromServer,
                defaultValue: `Showing the latest ${calls.length} of ${totalFromServer}`,
              })}
            </span>
          )}
        </div>
      </div>

      {/* Selection / bulk action bar */}
      {displayedList.length > 0 && (
        <div
          className={cn(
            "sticky top-2 z-10 flex flex-col justify-between gap-2 rounded-xl border p-2.5 text-xs transition-colors sm:flex-row sm:items-center",
            selectedIds.size > 0
              ? "border-primary/40 bg-primary/5 backdrop-blur"
              : "border-border/70 bg-muted/30",
          )}
        >
          <div className="flex items-center gap-3 ps-1">
            <Checkbox
              checked={selectedIds.size > 0 && selectedIds.size === displayedList.length}
              onCheckedChange={handleToggleSelectAll}
              aria-label={t("common.selectAll", "Select all")}
            />
            <span
              className={cn(
                selectedIds.size > 0 ? "font-semibold text-foreground" : "text-muted-foreground",
              )}
            >
              {selectedIds.size > 0
                ? t("voice.inbox.selectedCount", {
                    count: selectedIds.size,
                    defaultValue: `${selectedIds.size} selected`,
                  })
                : t("common.selectAll", "Select all")}
            </span>
          </div>

          {selectedIds.size > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {canManage && !assigneesUnavailable && assignees.length > 0 && (
                <AssigneeSelect
                  value={undefined}
                  assignees={assignees}
                  onChange={handleBulkAssign}
                  isPending={isBulkProcessing}
                  compact
                />
              )}
              {canManage && (
                <Button
                  size="sm"
                  variant="default"
                  className="h-8 gap-1.5 text-xs"
                  onClick={() => handleBulkMark(activeTab === "open")}
                  disabled={isBulkProcessing}
                >
                  {activeTab === "open" ? (
                    <>
                      <CheckCheck className="h-3.5 w-3.5" />
                      <span>{t("voice.inbox.markAllHandled", "Mark selected handled")}</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>{t("voice.inbox.reopenSelected", "Reopen selected")}</span>
                    </>
                  )}
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                className="h-8 gap-1.5 text-xs"
                onClick={() => handleExport(true)}
              >
                <Download className="h-3.5 w-3.5" />
                {t("voice.inbox.exportSelected", "Export selected")}
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={resetSelection}
                aria-label={t("voice.inbox.clearSelection", "Clear selection")}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>
      )}

      {/* List */}
      {isLoading ? (
        <div className="space-y-3" data-testid="inbox-loading">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex items-start gap-3.5 rounded-xl border border-border/60 bg-card p-4"
            >
              <Skeleton className="mt-0.5 h-4 w-4 rounded" />
              <div className="flex-1 space-y-2">
                <div className="flex gap-2">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-14" />
                </div>
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/3" />
              </div>
              <Skeleton className="hidden h-8 w-28 lg:block" />
            </div>
          ))}
        </div>
      ) : displayedList.length === 0 ? (
        <Card className="flex flex-col items-center justify-center border-dashed border-border/80 p-12 text-center">
          {hasAnyFilter && !sourceListEmpty ? (
            <>
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <SearchX className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-semibold text-foreground">
                {t("voice.inbox.noMatches", "No follow-ups match your filters")}
              </h3>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                {t("voice.inbox.noMatchesHint", "Try a different search or clear the filters.")}
              </p>
              <Button
                size="sm"
                variant="outline"
                className="mt-4 h-8 text-xs"
                onClick={clearAllFilters}
              >
                {t("voice.inbox.filters.clear", "Clear filters")}
              </Button>
            </>
          ) : (
            <>
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-semibold text-foreground">
                {activeTab === "open"
                  ? t("voice.inbox.noneOpen", "All Caught Up!")
                  : t("voice.inbox.noneDone", "No completed follow-ups yet")}
              </h3>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                {activeTab === "open"
                  ? t(
                      "voice.inbox.noneOpenHint",
                      "No pending customer calls require follow-up. New inquiries flagged with questions or callbacks will appear here.",
                    )
                  : t(
                      "voice.inbox.noneDoneHint",
                      "Calls you resolve will move into this tab for historical reference.",
                    )}
              </p>
            </>
          )}
        </Card>
      ) : (
        <div className="space-y-2.5">
          {displayedList.map((call, index) => (
            <InboxRow
              key={call.id}
              call={call}
              isSelected={selectedIds.has(call.id)}
              isFocused={index === focusedIndex}
              onToggleSelect={() => handleToggleSelectOne(call.id)}
              onOpen={() => {
                setFocusedIndex(index);
                setDrawerCallId(call.id);
              }}
              disabled={!canManage}
              onMarkHandled={(handled) => markOne(call, handled)}
              assignees={canManage ? assignees : undefined}
              assigneesUnavailable={canManage && assigneesUnavailable}
              onAssign={canManage ? (assigneeId) => assignOne(call, assigneeId) : undefined}
            />
          ))}
        </div>
      )}

      <InboxCallDrawer
        call={drawerCall}
        onOpenChange={(open) => {
          if (!open) setDrawerCallId(null);
        }}
        canManage={canManage}
        onMarkHandled={markOne}
        assignees={canManage ? assignees : undefined}
        assigneesUnavailable={canManage && assigneesUnavailable}
        onAssign={canManage ? assignOne : undefined}
      />
    </div>
  );
}

export default InboxView;
