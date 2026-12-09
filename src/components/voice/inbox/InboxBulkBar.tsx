"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { CheckCheck, Download, RotateCcw, X } from "lucide-react";
import { Button, Checkbox, cn } from "@ahmedashrafgaber2018/ui";
import { AssigneeSelect } from "@/components/voice/AssigneeSelect";
import type { VoiceAssignee } from "@/types/voice";

export interface InboxBulkBarProps {
  totalCount: number;
  selectedCount: number;
  activeTab: "open" | "done";
  canManage: boolean;
  assignees: VoiceAssignee[];
  assigneesUnavailable: boolean;
  isBulkProcessing: boolean;
  onToggleSelectAll: () => void;
  onBulkAssign: (assigneeId: number | null) => void;
  onBulkMark: (handled: boolean) => void;
  onExportSelected: () => void;
  onClearSelection: () => void;
}

export function InboxBulkBar({
  totalCount,
  selectedCount,
  activeTab,
  canManage,
  assignees,
  assigneesUnavailable,
  isBulkProcessing,
  onToggleSelectAll,
  onBulkAssign,
  onBulkMark,
  onExportSelected,
  onClearSelection,
}: InboxBulkBarProps) {
  const { t } = useTranslation();

  if (totalCount === 0) return null;

  return (
    <div
      className={cn(
        "sticky top-2 z-10 flex flex-col justify-between gap-2 rounded-xl border p-2.5 text-xs transition-colors sm:flex-row sm:items-center",
        selectedCount > 0
          ? "border-primary/40 bg-primary/5 backdrop-blur"
          : "border-border/70 bg-muted/30",
      )}
    >
      <div className="flex items-center gap-3 ps-1">
        <Checkbox
          checked={selectedCount > 0 && selectedCount === totalCount}
          onCheckedChange={onToggleSelectAll}
          aria-label={t("common.selectAll", "Select all")}
        />
        <span
          className={cn(
            selectedCount > 0 ? "font-semibold text-foreground" : "text-muted-foreground",
          )}
        >
          {selectedCount > 0
            ? t("voice.inbox.selectedCount", {
                count: selectedCount,
                defaultValue: `${selectedCount} selected`,
              })
            : t("common.selectAll", "Select all")}
        </span>
      </div>

      {selectedCount > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {canManage && !assigneesUnavailable && assignees.length > 0 && (
            <AssigneeSelect
              value={undefined}
              assignees={assignees}
              onChange={onBulkAssign}
              isPending={isBulkProcessing}
              compact
            />
          )}
          {canManage && (
            <Button
              size="sm"
              variant="default"
              className="h-8 gap-1.5 text-xs"
              onClick={() => onBulkMark(activeTab === "open")}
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
            onClick={onExportSelected}
          >
            <Download className="h-3.5 w-3.5" />
            {t("voice.inbox.exportSelected", "Export selected")}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            onClick={onClearSelection}
            aria-label={t("voice.inbox.clearSelection", "Clear selection")}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
    </div>
  );
}
