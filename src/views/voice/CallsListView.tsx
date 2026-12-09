"use client";

import * as React from "react";
import { useState, useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  Download,
  Eye,
  CheckCircle,
  AlertCircle,
  Loader2,
  PanelRightOpen,
  Phone,
  ShoppingBag,
} from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ahmedashrafgaber2018/ui";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@ahmedashrafgaber2018/ui";
import { SharedPagination } from "@/components/SharedTablePaginated";
import { CallsFilters } from "@/components/voice/CallsFilters";
import { OutcomeChip } from "@/components/voice/OutcomeChip";
import { SentimentChip } from "@/components/voice/SentimentChip";
import { InboxCallDrawer } from "@/components/voice/InboxCallDrawer";
import {
  useVoiceCalls,
  useVoiceAgents,
  useVoiceMutations,
  useVoiceAssignees,
} from "@/services/voice/queries";
import { fetchVoiceCalls, voiceErrorMessage } from "@/services/voiceService";
import { useShopAdvisor } from "@/services/voice/shopAdvisorQueries";
import { formatCallDuration, formatDateTime, voiceLocale } from "@/lib/voice/format";
import { formatRelativeAge } from "@/lib/voice/inbox";
import { generateCallsCsv } from "@/lib/voice/callsCsv";
import { useVoicePermission } from "@/hooks/useVoicePermission";
import type { VoiceCallRow, VoiceCallsQuery, VoiceCallOutcome } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";
import { toast } from "sonner";

const PAGE_SIZES = [15, 25, 50, 100];

export function CallsListView() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isNavigating, startTransition] = useTransition();

  const { manage: canManage } = useVoicePermission();
  const { markHandled, updateCall } = useVoiceMutations();
  // Shop Advisor calls carry its id as agent_id (source stays "widget") — label them.
  const { data: shopAdvisor } = useShopAdvisor();
  const shopAdvisorId = shopAdvisor?.id ?? null;
  const [isExporting, setIsExporting] = useState(false);
  /** Row whose "Mark handled" request is in flight (only that row is disabled). */
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const {
    data: assignees = [],
    isError: assigneesError,
    isLoading: assigneesLoading,
    fetchStatus: assigneesFetchStatus,
  } = useVoiceAssignees({ enabled: canManage });
  const assigneesUnavailable =
    assigneesError ||
    (!assigneesLoading && assigneesFetchStatus === "idle" && assignees.length === 0);

  // Sync state with URL search params
  const filters: VoiceCallsQuery = React.useMemo(() => {
    const from = searchParams.get("from") || undefined;
    const to = searchParams.get("to") || undefined;
    const agent_id = searchParams.get("agent_id") || undefined;
    const outcome = (searchParams.get("outcome") as VoiceCallOutcome) || undefined;
    const needs_followup = searchParams.get("needs_followup") === "true" ? true : undefined;
    const page = parseInt(searchParams.get("page") || "1", 10);
    const per_page = parseInt(searchParams.get("per_page") || "15", 10);

    return {
      from,
      to,
      agent_id,
      outcome,
      needs_followup,
      page,
      per_page,
    };
  }, [searchParams]);

  const updateFilters = (next: VoiceCallsQuery) => {
    const params = new URLSearchParams();
    if (next.from) params.set("from", next.from);
    if (next.to) params.set("to", next.to);
    if (next.agent_id) params.set("agent_id", next.agent_id);
    if (next.outcome) params.set("outcome", next.outcome);
    if (next.needs_followup) params.set("needs_followup", "true");
    if (next.page && next.page > 1) params.set("page", String(next.page));
    if (next.per_page && next.per_page !== 15) params.set("per_page", String(next.per_page));

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const { data: agentsData } = useVoiceAgents();
  const agents = agentsData?.agents || [];

  const { data: callsData, isLoading, isError, refetch } = useVoiceCalls(filters);

  const calls = React.useMemo(() => callsData?.items || [], [callsData?.items]);
  const total = callsData?.total || 0;
  const currentPage = callsData?.page || 1;
  const lastPage = callsData?.last_page || 1;
  const pageSize = callsData?.per_page || 15;

  const previewCall = React.useMemo(
    () => (previewId ? (calls.find((c) => c.id === previewId) ?? null) : null),
    [previewId, calls],
  );

  const handleMarkHandled = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      setPendingId(id);
      const res = await markHandled.mutateAsync(id);
      toast.success(
        (res as { message?: string } | undefined)?.message ||
          t("voice.calls.detail.handled", "Marked as handled"),
      );
    } catch (err: unknown) {
      toast.error(voiceErrorMessage(err, (k, d) => t(k, d)));
    } finally {
      setPendingId(null);
    }
  };

  const handleExportCsv = async () => {
    setIsExporting(true);
    toast.info(t("voice.calls.exporting", "Exporting calls..."));

    try {
      // Backend validates per_page <= 100.
      // Fetch up to 1000 records across pages using per_page: 100.
      const exportParams = {
        from: filters.from,
        to: filters.to,
        agent_id: filters.agent_id,
        outcome: filters.outcome,
        needs_followup: filters.needs_followup,
        per_page: 100,
      };

      const firstPage = await fetchVoiceCalls({
        ...exportParams,
        page: 1,
      });

      if (!firstPage.items || firstPage.items.length === 0) {
        toast.warning(t("voice.calls.noCalls", "No calls to export"));
        return;
      }

      let allItems = [...firstPage.items];
      const maxPages = Math.min(firstPage.last_page || 1, 10);

      if (maxPages > 1) {
        const remainingPagePromises = [];
        for (let p = 2; p <= maxPages; p++) {
          remainingPagePromises.push(
            fetchVoiceCalls({
              ...exportParams,
              page: p,
            }),
          );
        }
        const remainingPages = await Promise.all(remainingPagePromises);
        for (const pageData of remainingPages) {
          if (pageData.items && pageData.items.length > 0) {
            allItems = allItems.concat(pageData.items);
          }
        }
      }

      const csv = generateCallsCsv(allItems);
      // UTF-8 BOM so Excel renders Arabic agent names / intents correctly.
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const dateStr = new Date().toISOString().slice(0, 10);
      link.setAttribute("href", url);
      link.setAttribute("download", `rgeeb-calls-${dateStr}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(
        t("common.exportSuccess", "Export completed successfully", {
          count: allItems.length,
        }),
      );
    } catch (err: unknown) {
      console.error("Failed to export calls CSV:", err);
      toast.error(voiceErrorMessage(err, (k, d) => t(k, d)));
    } finally {
      setIsExporting(false);
    }
  };

  const columns: DataTableColumn<VoiceCallRow>[] = [
    {
      key: "started_at",
      header: t("voice.calls.columns.started", "Started"),
      render: (row) => (
        <div className="flex flex-col text-xs">
          <span className="font-medium text-foreground">
            {formatDateTime(row.started_at, i18n.language)}
          </span>
          <span className="text-[11px] text-muted-foreground">
            {formatRelativeAge(row.started_at, i18n.language)} ·{" "}
            {t(`voice.calls.source.${row.source}`, row.source)}
          </span>
        </div>
      ),
    },
    {
      key: "agent_name",
      header: t("voice.calls.columns.agent", "Agent"),
      render: (row) => (
        <div className="flex flex-col text-xs">
          <span className="flex flex-wrap items-center gap-1.5 font-medium text-foreground">
            {row.agent_name || "—"}
            {shopAdvisorId && row.agent_id === shopAdvisorId && (
              <Badge
                variant="outline"
                className="gap-1 border-primary/30 bg-primary/10 px-1.5 py-0 text-[10px] text-primary"
              >
                <ShoppingBag className="h-3 w-3" />
                {t("voice.nav.shopAdvisor", "Shop Advisor")}
              </Badge>
            )}
          </span>
          {row.caller_ref && (
            <span
              className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground"
              dir="ltr"
            >
              <Phone className="h-3 w-3 opacity-60" />
              {row.caller_ref}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "duration",
      header: t("voice.calls.columns.duration", "Duration"),
      render: (row) => (
        <span className="font-mono text-xs text-muted-foreground" dir="ltr">
          {formatCallDuration(row.seconds)}
        </span>
      ),
    },
    {
      key: "outcome",
      header: t("voice.calls.columns.outcome", "Outcome"),
      render: (row) => <OutcomeChip outcome={row.outcome} />,
    },
    {
      key: "sentiment",
      header: t("voice.calls.columns.sentiment", "Sentiment"),
      render: (row) => <SentimentChip value={row.sentiment} />,
    },
    {
      key: "intent",
      header: t("voice.calls.columns.intent", "Intent"),
      render: (row) =>
        row.intent ? (
          <Badge variant="secondary" className="text-[11px] font-medium">
            {row.intent}
          </Badge>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      key: "needs_followup",
      header: t("voice.calls.columns.followup", "Follow-up"),
      render: (row) => {
        if (!row.needs_followup) {
          return <span className="text-xs text-muted-foreground">—</span>;
        }

        if (row.handled_at) {
          return (
            <Badge
              variant="outline"
              className="gap-1 border-status-success/20 bg-status-success/10 text-[11px] text-status-success"
            >
              <CheckCircle className="h-3 w-3" />
              <span>{t("voice.calls.detail.handled", "Handled")}</span>
            </Badge>
          );
        }

        return (
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="gap-1 border-primary/30 bg-primary/10 text-[11px] text-primary"
            >
              <AlertCircle className="h-3 w-3" />
              <span>{t("voice.calls.filters.followup", "Needs Follow-up")}</span>
            </Badge>
            {canManage && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={(e) => handleMarkHandled(row.id, e)}
                disabled={pendingId === row.id}
                className="h-6 gap-1 px-2 text-[11px] text-primary hover:bg-primary/10 hover:text-primary"
              >
                {pendingId === row.id && <Loader2 className="h-3 w-3 animate-spin" />}
                {t("voice.calls.detail.markHandled", "Mark handled")}
              </Button>
            )}
          </div>
        );
      },
    },
    {
      key: "actions",
      header: "",
      cellClassName: "text-end",
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setPreviewId(row.id)}
                  className="h-7 w-7 text-muted-foreground hover:text-foreground"
                  aria-label={t("voice.inbox.quickView", "Quick view")}
                >
                  <PanelRightOpen className="h-3.5 w-3.5 rtl:-scale-x-100" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t("voice.inbox.quickView", "Quick view")}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => router.push(`/dashboard/calls/${row.id}`)}
            className="h-7 gap-1.5 px-2.5 text-xs"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>{t("common.view", "View")}</span>
          </Button>
        </div>
      ),
    },
  ];

  const numberFmt = new Intl.NumberFormat(voiceLocale(i18n.language));

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t("voice.calls.title", "Call Logs")}
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            {t(
              "voice.calls.subtitle",
              "Search and inspect call recordings, transcripts, AI sentiment, and follow-up tasks.",
            )}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleExportCsv}
          disabled={isExporting || calls.length === 0}
          className="h-9 w-full shrink-0 gap-1.5 text-xs sm:w-auto"
        >
          {isExporting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5" />
          )}
          <span>{t("voice.calls.export", "Export CSV")}</span>
        </Button>
      </div>

      {/* Filter Bar */}
      <CallsFilters filters={filters} onFiltersChange={updateFilters} agents={agents} />

      {/* Result summary */}
      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          {isNavigating && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />}
          {!isLoading &&
            t("voice.calls.resultCount", {
              count: total,
              formatted: numberFmt.format(total),
              defaultValue: `${numberFmt.format(total)} calls`,
            })}
        </span>
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline">{t("voice.calls.perPage", "Rows per page")}</span>
          <Select
            value={String(filters.per_page ?? 15)}
            onValueChange={(v) => updateFilters({ ...filters, per_page: Number(v), page: 1 })}
          >
            <SelectTrigger
              className="h-8 w-[76px] text-xs"
              aria-label={t("voice.calls.perPage", "Rows per page")}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZES.map((n) => (
                <SelectItem key={n} value={String(n)} className="text-xs">
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Data Table */}
      <div
        className={cn(
          "overflow-hidden overflow-x-auto rounded-2xl border border-border/80 bg-card shadow-xs transition-opacity",
          isNavigating && "opacity-70",
        )}
      >
        <DataTable
          columns={columns}
          data={calls}
          isLoading={isLoading}
          isError={isError}
          onRefresh={() => refetch()}
          rowClassName={(row) =>
            row.needs_followup && !row.handled_at
              ? "shadow-[inset_3px_0_0_0_var(--primary)] rtl:shadow-[inset_-3px_0_0_0_var(--primary)]"
              : undefined
          }
          emptyMessage={t("voice.calls.noCalls", "No calls in this period")}
          emptyDescription={t(
            "voice.calls.noCallsHint",
            "Adjust your date range or filters to view call records.",
          )}
          emptyAction={
            <Button
              variant="outline"
              size="sm"
              onClick={() => updateFilters({ page: 1, per_page: filters.per_page })}
            >
              {t("common.reset", "Reset filters")}
            </Button>
          }
        />

        {/* Pagination */}
        {total > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-border/80 p-4 sm:flex-row">
            <span className="text-xs text-muted-foreground">
              {t("common.showingOf", "Showing {{start}}–{{end}} of {{total}}", {
                start: (currentPage - 1) * pageSize + 1,
                end: Math.min(currentPage * pageSize, total),
                total: total.toLocaleString(voiceLocale(i18n.language)),
              })}
            </span>
            <SharedPagination
              currentPage={currentPage}
              totalPages={lastPage}
              pageSize={pageSize}
              totalItems={total}
              onPageChange={(page) => updateFilters({ ...filters, page })}
            />
          </div>
        )}
      </div>

      <InboxCallDrawer
        call={previewCall}
        onOpenChange={(open) => {
          if (!open) setPreviewId(null);
        }}
        canManage={canManage}
        onMarkHandled={async (call, handled) => {
          try {
            await markHandled.mutateAsync({ callId: call.id, handled });
          } catch (err) {
            toast.error(voiceErrorMessage(err, (k, d) => t(k, d)));
          }
        }}
        assignees={canManage ? assignees : undefined}
        assigneesUnavailable={canManage && assigneesUnavailable}
        onAssign={
          canManage
            ? async (call, assigneeId) => {
                try {
                  await updateCall.mutateAsync({
                    callId: call.id,
                    input: { assignee_id: assigneeId },
                  });
                } catch (err) {
                  toast.error(voiceErrorMessage(err, (k, d) => t(k, d)));
                }
              }
            : undefined
        }
      />
    </div>
  );
}
