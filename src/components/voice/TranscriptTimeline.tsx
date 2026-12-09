"use client";

import * as React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Copy, Check, Search, Lock, User, Bot, Wrench } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Input } from "@ahmedashrafgaber2018/ui";
import { formatCallDuration } from "@/lib/voice/format";
import type { VoiceTranscriptTurn, VoiceLanguage } from "@/types/voice";
import { toast } from "sonner";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface TranscriptTimelineProps {
  turns: VoiceTranscriptTurn[];
  language?: VoiceLanguage;
  highlightQuery?: string;
  live?: boolean;
  /** Backend reported the transcript was not stored or has expired */
  unavailable?: boolean;
  className?: string;
}

export function TranscriptTimeline({
  turns = [],
  language = "ar",
  highlightQuery = "",
  live = false,
  unavailable = false,
  className,
}: TranscriptTimelineProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [filterQuery, setFilterQuery] = useState(highlightQuery);

  const filteredTurns = turns.filter((turn) => {
    if (!filterQuery.trim()) return true;
    return turn.text.toLowerCase().includes(filterQuery.toLowerCase());
  });

  const handleCopyTranscript = async () => {
    const text = turns
      .map(
        (t) =>
          `[${formatCallDuration(Math.round(t.t))}] ${t.role.toUpperCase()}: ${
            t.text || (t.redacted ? "[REDACTED]" : "")
          }`,
      )
      .join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success(t("voice.calls.detail.copied", "Transcript copied"));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("common.copyFailed", "Failed to copy transcript"));
    }
  };

  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-4 shadow-xs",
        className,
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="font-bold text-base text-foreground">
            {t("voice.calls.detail.transcript", "Conversation Transcript")}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {t("voice.calls.detail.turnsCount", "{{count}} turns recorded", {
              count: turns.length,
            })}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-40 sm:w-56">
            <Search className="w-3.5 h-3.5 absolute start-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder={t("voice.calls.detail.search", "Search transcript...")}
              className="h-8 text-xs ps-8"
            />
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyTranscript}
            disabled={turns.length === 0}
            className="h-8 text-xs gap-1.5 shrink-0"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-status-success" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{t("voice.calls.detail.copy", "Copy text")}</span>
          </Button>
        </div>
      </div>

      {/* Transcript timeline container */}
      <div className="max-h-[500px] overflow-y-auto space-y-3 pe-2 pt-2">
        {filteredTurns.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
            {turns.length === 0
              ? unavailable
                ? t(
                    "voice.calls.detail.transcriptUnavailable",
                    "Transcript is not available for this call.",
                  )
                : t("voice.calls.detail.noTranscript", "No transcript recorded for this call.")
              : t("voice.calls.detail.noMatches", "No matching turns found.")}
          </div>
        ) : (
          <ol className="space-y-3" role="list">
            {filteredTurns.map((turn, index) => {
              const formattedTime = formatCallDuration(Math.round(turn.t));

              if (turn.role === "tool") {
                return (
                  <li
                    key={index}
                    role="listitem"
                    aria-label={`Tool action at ${formattedTime}`}
                    className="flex justify-center"
                  >
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted/60 border border-border text-[11px] font-mono text-muted-foreground">
                      <Wrench className="w-3 h-3 text-primary" />
                      <span>{turn.text}</span>
                      <span>· {formattedTime}</span>
                    </span>
                  </li>
                );
              }

              const isUser = turn.role === "user";

              return (
                <li
                  key={index}
                  role="listitem"
                  aria-label={`${turn.role} at ${formattedTime}`}
                  className={cn("flex flex-col", isUser ? "items-start" : "items-end")}
                >
                  <div className="flex items-center gap-1.5 mb-1 px-1 text-[11px] text-muted-foreground font-medium">
                    {isUser ? (
                      <>
                        <User className="w-3 h-3 text-primary" />
                        <span>{t("voice.calls.detail.callerTurn", "Caller")}</span>
                      </>
                    ) : (
                      <>
                        <span>{t("voice.calls.detail.agent", "AI Agent")}</span>
                        <Bot className="w-3 h-3 text-primary" />
                      </>
                    )}
                    <span>· {formattedTime}</span>
                  </div>

                  <div
                    dir="auto"
                    className={cn(
                      "max-w-[85%] sm:max-w-[75%] p-3.5 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-2xs",
                      isUser
                        ? "bg-muted/70 text-foreground rounded-ts-none border border-border"
                        : "bg-primary text-primary-foreground rounded-te-none",
                    )}
                  >
                    {turn.text ? (
                      <span className="whitespace-pre-wrap break-words">{turn.text}</span>
                    ) : turn.redacted ? (
                      <span className="flex items-center gap-1.5 text-xs italic opacity-80">
                        <Lock className="w-3.5 h-3.5" />
                        <span>{t("voice.calls.detail.redacted", "redacted")}</span>
                      </span>
                    ) : null}
                    {turn.text && turn.redacted ? (
                      <span
                        className="mt-1.5 flex items-center gap-1 text-[10px] opacity-70"
                        title={t("voice.calls.detail.redacted", "redacted")}
                      >
                        <Lock className="w-3 h-3" />
                        <span>{t("voice.calls.detail.redacted", "redacted")}</span>
                      </span>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
