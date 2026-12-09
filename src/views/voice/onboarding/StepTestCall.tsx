"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Info, CheckCircle2 } from "lucide-react";
import { WidgetPreview } from "@/components/voice/WidgetPreview";
import { useWidgetSnippet } from "@/services/voice/queries";
import type { VoiceAgent, VoiceTenant } from "@/types/voice";

export interface StepTestCallProps {
  tenant: VoiceTenant;
  agent?: VoiceAgent;
  hasDocuments: boolean;
  onCallEnded: () => void;
  isDone: boolean;
}

export function StepTestCall({
  tenant,
  agent,
  hasDocuments,
  onCallEnded,
  isDone,
}: StepTestCallProps) {
  const { t } = useTranslation();
  // The full pk_test key is used only as the preview iframe's data-key, never rendered as text.
  const { data: snippetData } = useWidgetSnippet({ enabled: Boolean(agent) });

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-foreground">
          {t("voice.onboarding.step4", "4. Make a Test Call")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t(
            "voice.onboarding.step4Hint",
            "Try a live test call directly from this preview sandbox. Test calls are capped at 2 minutes and free.",
          )}
        </p>
      </div>

      {!hasDocuments && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl border border-status-warning/30 bg-status-warning/10 text-foreground text-xs">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            {t(
              "voice.onboarding.noDocsHint",
              "You have not uploaded any documents yet. Your agent will answer from general instructions only.",
            )}
          </span>
        </div>
      )}

      {isDone && (
        <div className="flex items-center gap-2 p-3 rounded-xl border border-status-success/30 bg-status-success/10 text-status-success text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{t("voice.onboarding.done", "First call completed successfully!")}</span>
        </div>
      )}

      {agent ? (
        <WidgetPreview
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
          height={460}
          onState={(state) => {
            if (state === "ended") {
              onCallEnded();
            }
          }}
        />
      ) : (
        <div className="p-8 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
          {t("voice.agents.noAgents", "Please create an agent in Step 2 before testing calls.")}
        </div>
      )}
    </div>
  );
}
