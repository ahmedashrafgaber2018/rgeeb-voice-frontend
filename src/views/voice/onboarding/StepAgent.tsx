"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2 } from "lucide-react";
import { AgentForm } from "@/components/voice/AgentForm";
import type {
  VoiceTenant,
  VoiceAgent,
  VoiceAgentInput,
  VoiceCatalogVoice,
  VoiceDocument,
  VoiceTool,
} from "@/types/voice";

export interface StepAgentProps {
  tenant: VoiceTenant;
  agents: VoiceAgent[];
  voices: VoiceCatalogVoice[];
  documents: VoiceDocument[];
  tools: VoiceTool[];
  onSaveAgent: (input: VoiceAgentInput) => void;
  isPending: boolean;
  isDone: boolean;
}

export function StepAgent({
  tenant,
  agents,
  voices,
  documents,
  tools,
  onSaveAgent,
  isPending,
  isDone,
}: StepAgentProps) {
  const { t } = useTranslation();

  const defaultAgent = agents.find((a) => a.is_default) || agents[0];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-foreground">
          {t("voice.onboarding.step2", "2. Configure your Voice Agent")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t(
            "voice.onboarding.step2Hint",
            "Choose a name, language dialect, voice persona, and your initial greeting.",
          )}
        </p>
      </div>

      {isDone && (
        <div className="flex items-center gap-2 p-3 rounded-xl border border-status-success/30 bg-status-success/10 text-status-success text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{t("voice.onboarding.agentReady", "Voice agent is active and ready.")}</span>
        </div>
      )}

      <AgentForm
        mode="quick"
        initial={defaultAgent}
        voices={voices}
        documents={documents}
        tools={tools}
        limits={tenant.limits}
        onSubmit={onSaveAgent}
        isPending={isPending}
        canManage={true}
      />
    </div>
  );
}
