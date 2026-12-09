"use client";

import * as React from "react";
import { useState, useTransition } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { voiceErrorMessage } from "@/services/voiceService";
import { toast } from "sonner";
import { PageLoadingSkeleton } from "@/components/dashboard/loading-skeleton";
import TranslatedErrorFallback from "@/components/dashboard/TranslatedErrorFallback";
import { WizardShell } from "@/views/voice/onboarding/WizardShell";
import { StepDocument } from "@/views/voice/onboarding/StepDocument";
import { StepAgent } from "@/views/voice/onboarding/StepAgent";
import { StepSnippet } from "@/views/voice/onboarding/StepSnippet";
import { StepTestCall } from "@/views/voice/onboarding/StepTestCall";
import {
  useVoiceTenant,
  useVoiceAgents,
  useVoiceDocuments,
  useVoiceTools,
  useWidgetSnippet,
  useVoiceMutations,
} from "@/services/voice/queries";
import { queryKeys } from "@/lib/queryKeys";
import type { VoiceAgentInput, VoiceDocument } from "@/types/voice";

export default function OnboardingView() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const qc = useQueryClient();

  const stepParam = parseInt(searchParams.get("step") || "1", 10);
  const currentStep = isNaN(stepParam) || stepParam < 1 || stepParam > 4 ? 1 : stepParam;

  const [skippedSteps, setSkippedSteps] = useState<Record<number, boolean>>({});

  const {
    data: tenant,
    isLoading: isTenantLoading,
    error: tenantError,
    refetch: refetchTenant,
  } = useVoiceTenant();

  const { data: agentsData, isLoading: isAgentsLoading } = useVoiceAgents();
  const { data: documents = [], isLoading: isDocsLoading } = useVoiceDocuments();
  const { data: tools = [] } = useVoiceTools();
  const { data: snippetData } = useWidgetSnippet();

  const { createAgent, updateAgent } = useVoiceMutations();
  const [isPendingAgent, startAgentTransition] = useTransition();

  if (isTenantLoading || isAgentsLoading || isDocsLoading) {
    return <PageLoadingSkeleton />;
  }

  if (tenantError || !tenant) {
    return <TranslatedErrorFallback error={tenantError as Error} reset={() => refetchTenant()} />;
  }

  const agents = agentsData?.agents || [];
  const voices = agentsData?.voices || [];

  const doneMap: Record<number, boolean> = {
    1: tenant.onboarding.has_document || documents.length > 0,
    2: tenant.onboarding.has_agent || agents.length > 0,
    3: tenant.onboarding.has_key || (tenant.keys && tenant.keys.length > 0),
    4: !!tenant.onboarding.first_call_at,
  };

  const isCurrentStepDone = !!doneMap[currentStep] || !!skippedSteps[currentStep];

  const handleStepChange = (step: number) => {
    router.push(`/dashboard/onboarding?step=${step}`);
  };

  const handleNext = () => {
    if (currentStep < 4) {
      handleStepChange(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      handleStepChange(currentStep - 1);
    }
  };

  const handleSkip = () => {
    setSkippedSteps((prev) => ({ ...prev, [currentStep]: true }));
    if (currentStep < 4) {
      handleStepChange(currentStep + 1);
    } else {
      handleFinish();
    }
  };

  const handleFinish = () => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("voice.onboarding.skipped", "1");
    }
    toast.success(t("voice.onboarding.done", "Setup completed successfully!"));
    router.push("/dashboard");
  };

  const handleDocumentUploaded = (doc: VoiceDocument) => {
    qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
    qc.invalidateQueries({ queryKey: queryKeys.voice.documents() });
    toast.success(t("voice.knowledge.ready", "Document indexed."));
  };

  const handleSaveAgent = (input: VoiceAgentInput) => {
    startAgentTransition(async () => {
      try {
        const existing = agents.find((a) => a.is_default) || agents[0];
        if (existing) {
          await updateAgent.mutateAsync({ id: existing.agent_id, input });
        } else {
          await createAgent.mutateAsync(input);
        }
        await qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
        await qc.invalidateQueries({ queryKey: queryKeys.voice.agents() });
        toast.success(t("voice.agents.saved", "Agent configured."));
        handleNext();
      } catch (err: unknown) {
        const msg = voiceErrorMessage(err, (k, d) => t(k, d));
        toast.error(msg);
      }
    });
  };

  const defaultAgent = agents.find((a) => a.is_default) || agents[0];

  return (
    <WizardShell
      currentStep={currentStep}
      doneMap={doneMap}
      onStepChange={handleStepChange}
      onNext={handleNext}
      onBack={handleBack}
      onSkip={handleSkip}
      onFinish={handleFinish}
      canProceed={isCurrentStepDone}
    >
      {currentStep === 1 && (
        <StepDocument
          tenant={tenant}
          agents={agents}
          onDocumentUploaded={handleDocumentUploaded}
          isDone={doneMap[1]}
        />
      )}

      {currentStep === 2 && (
        <StepAgent
          tenant={tenant}
          agents={agents}
          voices={voices}
          documents={documents}
          tools={tools}
          onSaveAgent={handleSaveAgent}
          isPending={isPendingAgent}
          isDone={doneMap[2]}
        />
      )}

      {currentStep === 3 && (
        <StepSnippet
          snippetData={snippetData}
          onCopied={() => {
            qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
          }}
          isDone={doneMap[3]}
        />
      )}

      {currentStep === 4 && (
        <StepTestCall
          tenant={tenant}
          agent={defaultAgent}
          hasDocuments={documents.length > 0 || doneMap[1]}
          onCallEnded={() => {
            qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
            qc.invalidateQueries({ queryKey: queryKeys.voice.calls() });
          }}
          isDone={doneMap[4]}
        />
      )}
    </WizardShell>
  );
}
