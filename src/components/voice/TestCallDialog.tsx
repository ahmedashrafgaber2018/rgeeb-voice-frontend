"use client";

import * as React from "react";
import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@ahmedashrafgaber2018/ui";
import { Button } from "@ahmedashrafgaber2018/ui";
import {
  WidgetPreview,
  type WidgetPreviewHandle,
  type PreviewState,
} from "@/components/voice/WidgetPreview";
import { queryKeys } from "@/lib/queryKeys";
import { useWidgetSnippet } from "@/services/voice/queries";
import { PhoneOff, Radio, Clock, AlertCircle } from "lucide-react";
import type { VoiceAgent } from "@/types/voice";

export interface TestCallDialogProps {
  agent?: VoiceAgent;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TestCallDialog({ agent, open, onOpenChange }: TestCallDialogProps) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const previewRef = useRef<WidgetPreviewHandle>(null);
  // Full pk_test key for the preview iframe only (never rendered as text).
  const { data: snippetData } = useWidgetSnippet({ enabled: open && Boolean(agent) });
  const [callState, setCallState] = useState<PreviewState>("idle");
  const [secondsRemaining, setSecondsRemaining] = useState<number>(120);

  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;

    if (callState === "listening" || callState === "speaking") {
      timer = setInterval(() => {
        setSecondsRemaining((prev) => {
          if (prev <= 1) {
            previewRef.current?.endTestCall();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (callState === "ended") {
      // Invalidate calls, usage, tenant after 5 seconds to show newly ended call
      setTimeout(() => {
        qc.invalidateQueries({ queryKey: queryKeys.voice.calls() });
        qc.invalidateQueries({ queryKey: queryKeys.voice.usage() });
        qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
      }, 5000);
    }

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [callState, qc]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && (callState === "listening" || callState === "speaking")) {
      previewRef.current?.endTestCall();
    }
    onOpenChange(nextOpen);
    if (!nextOpen) {
      setCallState("idle");
      setSecondsRemaining(120);
    }
  };

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const timeString = `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-2xl max-h-[90vh] overflow-y-auto p-0 sm:rounded-2xl dark:border-border/70 dark:bg-card">
        <DialogHeader className="p-4 sm:p-6 border-b border-border dark:border-border/60 bg-muted/20 dark:bg-muted/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <Radio className="w-4 h-4" />
              </div>
              <div>
                <DialogTitle className="text-base sm:text-lg font-bold">
                  {t("voice.install.startTestCall", "Voice Agent Test Call")}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  {t(
                    "voice.install.testCallHint",
                    "Test calls are capped at 2 minutes and do not consume your included minutes.",
                  )}
                </DialogDescription>
              </div>
            </div>

            {(callState === "listening" || callState === "speaking") && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-mono font-bold">
                <Clock className="w-3.5 h-3.5" />
                <span>{timeString}</span>
              </div>
            )}
          </div>
        </DialogHeader>

        <div className="p-4 sm:p-6">
          {agent ? (
            <WidgetPreview
              ref={previewRef}
              agentId={agent.agent_id}
              testKey={snippetData?.test_key || undefined}
              config={{
                agentId: agent.agent_id,
                lang: agent.language,
                theme: "#FE9920",
                position: "bottom-right",
                title: agent.name,
                greeting: agent.greeting,
              }}
              height={400}
              onState={setCallState}
            />
          ) : (
            <div className="p-8 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
              {t("voice.agents.noAgents", "No agent available for test call.")}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
