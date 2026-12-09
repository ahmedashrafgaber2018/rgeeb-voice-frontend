"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Download, Keyboard } from "lucide-react";
import {
  Button,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@ahmedashrafgaber2018/ui";

export interface InboxHeaderProps {
  canExport: boolean;
  onExportAll: () => void;
}

export function InboxHeader({ canExport, onExportAll }: InboxHeaderProps) {
  const { t } = useTranslation();

  return (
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
          onClick={onExportAll}
          disabled={!canExport}
        >
          <Download className="h-3.5 w-3.5" />
          {t("voice.inbox.exportCsv", "Export CSV")}
        </Button>
      </div>
    </div>
  );
}
