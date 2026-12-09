"use client";

import * as React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Sparkles,
  CheckSquare,
  Wrench,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  MessageSquare,
} from "lucide-react";
import { Badge } from "@ahmedashrafgaber2018/ui";
import { SentimentChip } from "@/components/voice/SentimentChip";
import type { VoiceCallDetail } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface CallSummaryCardProps {
  call: VoiceCallDetail;
  className?: string;
}

export function CallSummaryCard({ call, className }: CallSummaryCardProps) {
  const { t } = useTranslation();
  const [errorsOpen, setErrorsOpen] = useState(false);

  return (
    <div
      className={cn(
        "p-5 sm:p-6 rounded-2xl border border-border bg-card space-y-5 shadow-xs",
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <h3 className="font-bold text-base text-foreground">
            {t("voice.calls.detail.summary", "AI Call Summary")}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {call.intent && (
            <Badge variant="outline" className="font-mono text-xs">
              {call.intent}
            </Badge>
          )}
          <SentimentChip value={call.sentiment} />
        </div>
      </div>

      {/* Summary Narrative */}
      <p className="text-xs sm:text-sm text-foreground leading-relaxed">
        {call.summary || t("voice.calls.detail.noSummary", "No summary generated for this call.")}
      </p>

      {/* Action Items */}
      {call.action_items && call.action_items.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-border">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            {t("voice.calls.detail.actionItems", "Action Items")}
          </h4>
          <ul className="space-y-1.5">
            {call.action_items.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs text-foreground">
                <CheckSquare className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Tool Calls & Errors Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <Wrench className="w-3.5 h-3.5" />
          <span>
            {t("voice.calls.detail.toolCalls", "Tool Calls")}:{" "}
            <span className="font-semibold text-foreground">{call.tool_calls || 0}</span>
          </span>
        </div>

        {call.errors && call.errors.length > 0 && (
          <button
            type="button"
            onClick={() => setErrorsOpen(!errorsOpen)}
            className="flex items-center gap-1 text-destructive font-medium hover:underline cursor-pointer"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>
              {call.errors.length} {t("voice.calls.detail.errors", "errors")}
            </span>
            {errorsOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        )}
      </div>

      {/* Collapsible Errors List */}
      {errorsOpen && call.errors && call.errors.length > 0 && (
        <div className="p-3 rounded-xl border border-destructive/20 bg-destructive/5 space-y-1 text-xs font-mono text-destructive">
          {call.errors.map((err, i) => (
            <div key={i} className="truncate">
              • {err}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
