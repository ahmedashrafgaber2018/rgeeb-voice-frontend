"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Bot, User, ShieldCheck } from "lucide-react";
import { formatCallDuration } from "@/lib/voice/format";
import type { LiveCallTranscriptEvent } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface LiveTranscriptProps {
  turns: LiveCallTranscriptEvent["turn"][];
  className?: string;
}

export function LiveTranscript({ turns, className }: LiveTranscriptProps) {
  const { t } = useTranslation();
  const bottomRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns.length]);

  if (turns.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center text-muted-foreground min-h-[240px]">
        <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mb-2 animate-pulse">
          <Bot className="w-5 h-5 opacity-40" />
        </div>
        <p className="text-sm">
          {t("voice.live.waitingSpeech", "Listening... speech will appear here in real time.")}
        </p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-3 overflow-y-auto max-h-[380px] p-4 pe-2", className)}>
      {turns.map((turn, idx) => {
        const isUser = turn.role === "user";
        const isSupervisor = turn.role === "supervisor";

        return (
          <div
            key={idx}
            className={cn(
              "flex gap-2.5 max-w-[85%]",
              isUser ? "ms-auto flex-row-reverse" : "me-auto flex-row",
            )}
          >
            <div
              className={cn(
                "w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold",
                isUser
                  ? "bg-primary text-primary-foreground"
                  : isSupervisor
                    ? "bg-status-info text-white"
                    : "bg-primary/15 text-primary",
              )}
            >
              {isUser ? (
                <User className="w-3.5 h-3.5" />
              ) : isSupervisor ? (
                <ShieldCheck className="w-3.5 h-3.5" />
              ) : (
                <Bot className="w-3.5 h-3.5" />
              )}
            </div>

            <div
              className={cn(
                "rounded-2xl px-3.5 py-2 text-sm shadow-sm",
                isUser
                  ? "bg-primary text-primary-foreground rounded-se-none"
                  : isSupervisor
                    ? "bg-status-info/10 text-foreground border border-status-info/30 rounded-ss-none"
                    : "bg-muted text-foreground rounded-ss-none border border-border/40",
              )}
            >
              <div className="flex items-center justify-between gap-3 text-[10px] opacity-75 mb-1">
                <span className="font-semibold">
                  {isUser
                    ? t("voice.live.roleUser", "Caller")
                    : isSupervisor
                      ? t("voice.live.roleSupervisor", "Supervisor")
                      : t("voice.live.roleAgent", "AI Agent")}
                </span>
                <span className="font-mono">{formatCallDuration(turn.t)}</span>
              </div>
              <p className="leading-relaxed whitespace-pre-wrap">{turn.text}</p>
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
