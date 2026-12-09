"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { Badge } from "@ahmedashrafgaber2018/ui";
import type { VoiceDocumentStatus } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface DocumentStatusChipProps {
  status: VoiceDocumentStatus;
  error?: string | null;
  className?: string;
}

export function DocumentStatusChip({ status, error, className }: DocumentStatusChipProps) {
  const { t } = useTranslation();

  switch (status) {
    case "processing":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border bg-status-warning/10 text-status-warning border-status-warning/20",
            className,
          )}
        >
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
          <span>{t("voice.knowledge.processing", "Processing")}</span>
        </span>
      );

    case "ready":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border bg-status-success/10 text-status-success border-status-success/20",
            className,
          )}
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{t("voice.knowledge.ready", "Ready")}</span>
        </span>
      );

    case "failed":
    default:
      return (
        <span
          title={error || undefined}
          className={cn(
            "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border bg-destructive/10 text-destructive border-destructive/20",
            className,
          )}
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{t("voice.knowledge.failed", "Failed")}</span>
        </span>
      );
  }
}
