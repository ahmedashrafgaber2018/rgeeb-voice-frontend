"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { InboxCallDrawer } from "@/components/voice/InboxCallDrawer";
import { assigneeName } from "@/components/voice/AssigneeSelect";
import { InboxHeader } from "@/components/voice/inbox/InboxHeader";
import { InboxKpiStrip } from "@/components/voice/inbox/InboxKpiStrip";
import { InboxToolbar } from "@/components/voice/inbox/InboxToolbar";
import { InboxBulkBar } from "@/components/voice/inbox/InboxBulkBar";
import { InboxList } from "@/components/voice/inbox/InboxList";
import { useInboxShortcuts } from "@/components/voice/inbox/useInboxShortcuts";
import { useVoiceCalls, useVoiceMutations, useVoiceAssignees } from "@/services/voice/queries";
import { useVoicePermission } from "@/hooks/useVoicePermission";
import { useAuth } from "@/contexts/AuthContext";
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

export function InboxView() {
  const { t } = useTranslation();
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

  const resetSelection = React.useCallback(() => setSelectedIds(new Set()), []);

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
    [selectedIds, markHandled, refetch, resetSelection, t],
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

  useInboxShortcuts({
    displayedList,
    focusedIndex,
    setFocusedIndex,
    selectedCount: selectedIds.size,
    activeTab,
    canManage,
    searchRef,
    onToggleSelect: handleToggleSelectOne,
    onBulkMark: handleBulkMark,
    onMarkOne: markOne,
    onOpenCall: setDrawerCallId,
    onClearSelection: resetSelection,
  });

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

  return (
    <div className="space-y-5">
      <InboxHeader
        canExport={displayedList.length > 0}
        onExportAll={() => handleExport(false)}
      />

      <InboxKpiStrip kpis={kpis} isLoading={isLoading} />

      <InboxToolbar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          resetSelection();
          setFocusedIndex(-1);
        }}
        openCount={openCalls.length}
        doneCount={doneCalls.length}
        myId={myId}
        onlyMine={onlyMine}
        onToggleOnlyMine={() => {
          setOnlyMine((v) => !v);
          resetSelection();
        }}
        search={search}
        onSearchChange={setSearch}
        searchRef={searchRef}
        filters={filters}
        options={options}
        onFilterChange={setFilter}
        hasAnyFilter={hasAnyFilter}
        onClearAllFilters={clearAllFilters}
        shownCount={calls.length}
        totalFromServer={totalFromServer}
      />

      <InboxBulkBar
        totalCount={displayedList.length}
        selectedCount={selectedIds.size}
        activeTab={activeTab}
        canManage={canManage}
        assignees={assignees}
        assigneesUnavailable={assigneesUnavailable}
        isBulkProcessing={isBulkProcessing}
        onToggleSelectAll={handleToggleSelectAll}
        onBulkAssign={handleBulkAssign}
        onBulkMark={handleBulkMark}
        onExportSelected={() => handleExport(true)}
        onClearSelection={resetSelection}
      />

      <InboxList
        isLoading={isLoading}
        calls={displayedList}
        activeTab={activeTab}
        hasAnyFilter={hasAnyFilter}
        sourceListEmpty={sourceListEmpty}
        selectedIds={selectedIds}
        focusedIndex={focusedIndex}
        canManage={canManage}
        assignees={assignees}
        assigneesUnavailable={assigneesUnavailable}
        onClearAllFilters={clearAllFilters}
        onToggleSelect={handleToggleSelectOne}
        onOpenCall={(call, index) => {
          setFocusedIndex(index);
          setDrawerCallId(call.id);
        }}
        onMarkHandled={markOne}
        onAssign={assignOne}
      />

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
