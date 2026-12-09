"use client";

import * as React from "react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Play, Wrench } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Dialog, DialogContent } from "@ahmedashrafgaber2018/ui";
import { PageLoadingSkeleton } from "@/components/dashboard/loading-skeleton";
import TranslatedErrorFallback from "@/components/dashboard/TranslatedErrorFallback";
import { ToolForm } from "@/components/voice/ToolForm";
import { ToolTestConsole } from "@/components/voice/ToolTestConsole";
import {
  useVoiceTool,
  useVoiceTools,
  useVoiceTenant,
  useVoiceMutations,
} from "@/services/voice/queries";
import { useVoicePermission } from "@/hooks/useVoicePermission";
import { generateVoiceToolParams, testVoiceTool, voiceErrorMessage } from "@/services/voiceService";
import { queryKeys } from "@/lib/queryKeys";
import { toast } from "sonner";
import { cn } from "@ahmedashrafgaber2018/ui";
import type { VoiceToolInput, VoiceToolTestInput } from "@/types/voice";

export interface ToolEditorViewProps {
  toolId?: string; // undefined = create new
}

export default function ToolEditorView({ toolId }: ToolEditorViewProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { manage } = useVoicePermission();
  const qc = useQueryClient();

  const [testModalOpen, setTestModalOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const isNew = !toolId || toolId === "new";

  const {
    data: tool,
    isLoading: isToolLoading,
    error: toolError,
    refetch: refetchTool,
  } = useVoiceTool(isNew ? "" : toolId!, { enabled: !isNew });

  const { data: tools = [], isLoading: isToolsLoading } = useVoiceTools();

  const { data: tenant, isLoading: isTenantLoading, error: tenantError } = useVoiceTenant();

  const { createTool, updateTool } = useVoiceMutations();

  if (isTenantLoading || isToolsLoading || (!isNew && isToolLoading)) {
    return <PageLoadingSkeleton />;
  }

  if (tenantError || (!isNew && (toolError || !tool)) || !tenant) {
    return (
      <TranslatedErrorFallback
        error={((tenantError || toolError) as Error) || new Error("Failed to load tool")}
        reset={() => {
          if (!isNew) refetchTool();
        }}
      />
    );
  }

  const existingNames = tools.filter((t) => isNew || t.tool_id !== toolId).map((t) => t.name);

  const handleSubmit = (input: VoiceToolInput) => {
    if (!manage) return;

    startTransition(async () => {
      try {
        if (isNew) {
          const created = await createTool.mutateAsync(input);
          await qc.invalidateQueries({ queryKey: queryKeys.voice.tools() });
          toast.success(t("voice.tools.saved", "Tool created successfully"));
          router.push(`/dashboard/tools/${created.tool_id}`);
        } else {
          await updateTool.mutateAsync({ id: toolId!, input });
          await qc.invalidateQueries({ queryKey: queryKeys.voice.tools() });
          await qc.invalidateQueries({ queryKey: queryKeys.voice.tool(toolId!) });
          toast.success(t("voice.tools.saved", "Tool updated successfully"));
        }
      } catch (err: unknown) {
        const msg = voiceErrorMessage(err, (k, d) => t(k, d));
        toast.error(msg);
      }
    });
  };

  const handleGenerateParams = async (description: string) => {
    return generateVoiceToolParams({ description });
  };

  const handleRunTest = async (args: VoiceToolTestInput) => {
    if (!tool) throw new Error("No tool");
    return testVoiceTool(tool.tool_id, args);
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            asChild
            className="h-9 w-9 rounded-xl shrink-0 dark:border-border/70"
          >
            <Link href="/dashboard/tools">
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            </Link>
          </Button>

          <div>
            <h1
              className={cn(
                "text-xl sm:text-2xl font-bold tracking-tight text-foreground",
                !isNew && "font-mono",
              )}
            >
              {isNew ? t("voice.tools.new", "Create Integration Tool") : tool?.name}
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isNew
                ? t(
                    "voice.tools.newSubtitle",
                    "Define endpoint URL, parameters, and authentication",
                  )
                : t(
                    "voice.tools.editSubtitle",
                    "Modify HTTP request details and parameter mappings",
                  )}
            </p>
          </div>
        </div>

        {!isNew && tool && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setTestModalOpen(true)}
            className="gap-2 w-full sm:w-auto dark:border-border/70"
          >
            <Play className="w-3.5 h-3.5 fill-primary text-primary" />
            <span>{t("voice.tools.test", "Test Tool")}</span>
          </Button>
        )}
      </div>

      <ToolForm
        initial={isNew ? undefined : tool}
        existingNames={existingNames}
        onSubmit={handleSubmit}
        onGenerateParams={handleGenerateParams}
        isPending={isPending}
        canManage={manage}
      />

      {!isNew && tool && (
        <Dialog open={testModalOpen} onOpenChange={setTestModalOpen}>
          <DialogContent className="w-[95vw] sm:max-w-xl max-h-[90vh] overflow-y-auto sm:rounded-2xl p-0 dark:border-border/70 dark:bg-card">
            <ToolTestConsole tool={tool} onRun={handleRunTest} />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
