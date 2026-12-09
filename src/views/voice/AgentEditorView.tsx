"use client";

import * as React from "react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Radio, Bot } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { PageLoadingSkeleton } from "@/components/dashboard/loading-skeleton";
import TranslatedErrorFallback from "@/components/dashboard/TranslatedErrorFallback";
import { AgentForm } from "@/components/voice/AgentForm";
import { TestCallDialog } from "@/components/voice/TestCallDialog";
import { AgentZohoCard } from "@/components/voice/AgentZohoCard";
import {
  useVoiceAgent,
  useVoiceAgents,
  useVoiceAgentTemplates,
  useVoiceTenant,
  useVoiceDocuments,
  useVoiceTools,
  useVoiceMutations,
} from "@/services/voice/queries";
import { useVoicePermission } from "@/hooks/useVoicePermission";
import { queryKeys } from "@/lib/queryKeys";
import { voiceErrorMessage } from "@/services/voiceService";
import { toast } from "sonner";
import type { VoiceAgentInput } from "@/types/voice";

export interface AgentEditorViewProps {
  agentId?: string; // undefined = create new
}

export default function AgentEditorView({ agentId }: AgentEditorViewProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { manage } = useVoicePermission();
  const qc = useQueryClient();

  const [testDialogOpen, setTestDialogOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const isNew = !agentId || agentId === "new";

  const {
    data: agent,
    isLoading: isAgentLoading,
    error: agentError,
    refetch: refetchAgent,
  } = useVoiceAgent(isNew ? "" : agentId!, { enabled: !isNew });

  const { data: tenant, isLoading: isTenantLoading, error: tenantError } = useVoiceTenant();

  const { data: agentsData, isLoading: isAgentsLoading } = useVoiceAgents();

  const { data: documents = [], isLoading: isDocsLoading } = useVoiceDocuments();

  const { data: tools = [], isLoading: isToolsLoading } = useVoiceTools();

  const { data: templates = [] } = useVoiceAgentTemplates();

  const { createAgent, updateAgent } = useVoiceMutations();

  if (
    isTenantLoading ||
    isAgentsLoading ||
    isDocsLoading ||
    isToolsLoading ||
    (!isNew && isAgentLoading)
  ) {
    return <PageLoadingSkeleton />;
  }

  if (tenantError || (!isNew && (agentError || !agent)) || !tenant) {
    return (
      <TranslatedErrorFallback
        error={((tenantError || agentError) as Error) || new Error("Failed to load agent")}
        reset={() => {
          if (!isNew) refetchAgent();
        }}
      />
    );
  }

  const voices = agentsData?.voices || [];

  const handleSubmit = (input: VoiceAgentInput) => {
    if (!manage) return;

    startTransition(async () => {
      try {
        if (isNew) {
          const created = await createAgent.mutateAsync(input);
          await qc.invalidateQueries({ queryKey: queryKeys.voice.agents() });
          await qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
          toast.success(t("voice.agents.saved", "Agent created successfully"));
          router.push(`/dashboard/agents/${created.agent_id}`);
        } else {
          await updateAgent.mutateAsync({ id: agentId!, input });
          await qc.invalidateQueries({ queryKey: queryKeys.voice.agents() });
          await qc.invalidateQueries({ queryKey: queryKeys.voice.agent(agentId!) });
          await qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
          toast.success(t("voice.agents.saved", "Agent updated successfully"));
        }
      } catch (err: unknown) {
        const msg = voiceErrorMessage(err, (k, d) => t(k, d));
        toast.error(msg);
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" asChild className="h-8 w-8 dark:border-border/70">
            <Link href="/dashboard/agents">
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            </Link>
          </Button>

          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {isNew ? t("voice.agents.new", "Create Voice Agent") : agent?.name}
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isNew
                ? t(
                    "voice.agents.newSubtitle",
                    "Define prompt, voice, and documents for this agent",
                  )
                : t("voice.agents.editSubtitle", "Manage agent dialect, limits, and knowledge")}
            </p>
          </div>
        </div>

        {!isNew && agent && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setTestDialogOpen(true)}
            className="gap-2 w-full sm:w-auto dark:border-border/70"
          >
            <Radio className="w-3.5 h-3.5 text-primary" />
            <span>{t("voice.agents.testCall", "Test Call")}</span>
          </Button>
        )}
      </div>

      <AgentForm
        mode="full"
        initial={isNew ? undefined : agent}
        voices={voices}
        documents={documents}
        tools={tools}
        limits={tenant.limits}
        templates={templates}
        onSubmit={handleSubmit}
        isPending={isPending}
        canManage={manage}
      />

      {!isNew && agentId ? <AgentZohoCard agentId={agentId} /> : null}

      {!isNew && agent && (
        <TestCallDialog agent={agent} open={testDialogOpen} onOpenChange={setTestDialogOpen} />
      )}
    </div>
  );
}
