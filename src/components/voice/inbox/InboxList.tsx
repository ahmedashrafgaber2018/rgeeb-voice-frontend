"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, SearchX } from "lucide-react";
import { Button, Card, Skeleton } from "@ahmedashrafgaber2018/ui";
import { InboxRow } from "@/components/voice/InboxRow";
import type { VoiceAssignee, VoiceCallRow } from "@/types/voice";

export interface InboxListProps {
  isLoading: boolean;
  calls: VoiceCallRow[];
  activeTab: "open" | "done";
  hasAnyFilter: boolean;
  sourceListEmpty: boolean;
  selectedIds: Set<string>;
  focusedIndex: number;
  canManage: boolean;
  assignees: VoiceAssignee[];
  assigneesUnavailable: boolean;
  onClearAllFilters: () => void;
  onToggleSelect: (id: string) => void;
  onOpenCall: (call: VoiceCallRow, index: number) => void;
  onMarkHandled: (call: VoiceCallRow, handled: boolean) => Promise<void>;
  onAssign: (call: VoiceCallRow, assigneeId: number | null) => Promise<void>;
}

export function InboxList({
  isLoading,
  calls,
  activeTab,
  hasAnyFilter,
  sourceListEmpty,
  selectedIds,
  focusedIndex,
  canManage,
  assignees,
  assigneesUnavailable,
  onClearAllFilters,
  onToggleSelect,
  onOpenCall,
  onMarkHandled,
  onAssign,
}: InboxListProps) {
  const { t } = useTranslation();

  if (isLoading) {
    return (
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
    );
  }

  if (calls.length === 0) {
    return (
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
              onClick={onClearAllFilters}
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
    );
  }

  return (
    <div className="space-y-2.5">
      {calls.map((call, index) => (
        <InboxRow
          key={call.id}
          call={call}
          isSelected={selectedIds.has(call.id)}
          isFocused={index === focusedIndex}
          onToggleSelect={() => onToggleSelect(call.id)}
          onOpen={() => onOpenCall(call, index)}
          disabled={!canManage}
          onMarkHandled={(handled) => onMarkHandled(call, handled)}
          assignees={canManage ? assignees : undefined}
          assigneesUnavailable={canManage && assigneesUnavailable}
          onAssign={canManage ? (assigneeId) => onAssign(call, assigneeId) : undefined}
        />
      ))}
    </div>
  );
}
