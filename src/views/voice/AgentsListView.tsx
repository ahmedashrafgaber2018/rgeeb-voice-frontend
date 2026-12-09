"use client";

import * as React from "react";
import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import {
  Users,
  Plus,
  Radio,
  Edit,
  Trash2,
  Star,
  FileText,
  Wrench,
  AlertTriangle,
  Loader2,
  ArrowUpRight,
} from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import { Switch } from "@ahmedashrafgaber2018/ui";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@ahmedashrafgaber2018/ui";
import { PageLoadingSkeleton } from "@/components/dashboard/loading-skeleton";
import TranslatedErrorFallback from "@/components/dashboard/TranslatedErrorFallback";
import { TestCallDialog } from "@/components/voice/TestCallDialog";
import { useVoiceAgents, useVoiceTenant, useVoiceMutations } from "@/services/voice/queries";
import { useVoicePermission } from "@/hooks/useVoicePermission";
import { VOICE_PLANS } from "@/lib/voice/plans";
import { queryKeys } from "@/lib/queryKeys";
import { voiceErrorMessage } from "@/services/voiceService";
import { toast } from "sonner";
import type { VoiceAgent } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export default function AgentsListView() {
  const { t } = useTranslation();
  const { manage } = useVoicePermission();
  const qc = useQueryClient();

  const [testingAgent, setTestingAgent] = useState<VoiceAgent | null>(null);
  const [deletingAgent, setDeletingAgent] = useState<VoiceAgent | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  /** Agent whose active switch is saving (prevents double toggles). */
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const { data: tenant, isLoading: isTenantLoading, error: tenantError } = useVoiceTenant();

  const {
    data: agentsData,
    isLoading: isAgentsLoading,
    error: agentsError,
    refetch: refetchAgents,
  } = useVoiceAgents();

  const { updateAgent, deleteAgent } = useVoiceMutations();

  if (isTenantLoading || isAgentsLoading) {
    return <PageLoadingSkeleton />;
  }

  if (tenantError || agentsError || !tenant) {
    return (
      <TranslatedErrorFallback
        error={((tenantError || agentsError) as Error) || new Error("Failed to load agents")}
        reset={() => refetchAgents()}
      />
    );
  }

  const agents = agentsData?.agents || [];
  const voices = agentsData?.voices || [];

  const maxAgentsAllowed = tenant.limits?.max_agents ?? VOICE_PLANS[tenant.plan]?.agents ?? 1;
  const isAgentLimitReached = agents.length >= maxAgentsAllowed;
  const planLabel = t(`voice.plans.${tenant.plan}`, tenant.plan);

  const handleToggleActive = async (agent: VoiceAgent, nextActive: boolean) => {
    if (!manage || togglingId) return;
    setTogglingId(agent.agent_id);
    try {
      await updateAgent.mutateAsync({
        id: agent.agent_id,
        input: { is_active: nextActive },
      });
      await qc.invalidateQueries({ queryKey: queryKeys.voice.agents() });
      toast.success(
        nextActive
          ? t("voice.agents.activated", "Agent activated")
          : t("voice.agents.deactivated", "Agent deactivated"),
      );
    } catch (err: unknown) {
      toast.error(voiceErrorMessage(err, (k, d) => t(k, d)));
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingAgent) return;
    setIsDeleting(true);
    try {
      await deleteAgent.mutateAsync(deletingAgent.agent_id);
      await qc.invalidateQueries({ queryKey: queryKeys.voice.agents() });
      await qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
      toast.success(t("voice.agents.deleted", "Agent deleted"));
      setDeletingAgent(null);
    } catch (err: unknown) {
      toast.error(voiceErrorMessage(err, (k, d) => t(k, d)));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {t("voice.agents.title", "Voice Agents")}
            </h1>
            <Badge
              variant="outline"
              className={cn(
                "text-xs",
                isAgentLimitReached && "border-primary/40 bg-primary/10 text-primary",
              )}
              title={t("voice.agents.usedOfLimit", "Agents used of your plan limit")}
              dir="ltr"
            >
              {agents.length} / {maxAgentsAllowed}
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            {t(
              "voice.agents.subtitle",
              "Configure personas, languages, greeting scripts, and document access.",
            )}
          </p>
        </div>

        {manage && (
          <div className="flex w-full items-center gap-2 sm:w-auto">
            {isAgentLimitReached ? (
              <Button size="sm" asChild className="w-full gap-2 sm:w-auto">
                <Link href="/dashboard/usage">
                  <ArrowUpRight className="h-4 w-4" />
                  <span>{t("voice.agents.upgradeForMore", "Upgrade for more agents")}</span>
                </Link>
              </Button>
            ) : (
              <Button size="sm" asChild className="w-full gap-2 sm:w-auto">
                <Link href="/dashboard/agents/new">
                  <Plus className="h-4 w-4" />
                  <span>{t("voice.agents.new", "New Agent")}</span>
                </Link>
              </Button>
            )}
          </div>
        )}
      </div>

      {manage && isAgentLimitReached && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3 text-xs text-foreground"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>
            <span className="font-semibold">
              {t("voice.agents.limitReached", "Agent limit reached")}
            </span>
            {" — "}
            {t("voice.agents.limitReachedHint", "Your {{plan}} plan includes {{count}} agents.", {
              plan: planLabel,
              count: maxAgentsAllowed,
            })}
          </span>
        </div>
      )}

      {/* Agents Grid */}
      {agents.length === 0 ? (
        <div className="p-8 sm:p-12 text-center rounded-2xl border border-dashed border-border/80 dark:border-border/60 bg-card/60 dark:bg-card/40 space-y-4">
          <Users className="w-12 h-12 text-muted-foreground/60 mx-auto" />
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="font-bold text-base text-foreground">
              {t("voice.agents.noAgents", "No voice agents created yet")}
            </h3>
            <p className="text-xs text-muted-foreground">
              {t(
                "voice.agents.noAgentsHint",
                "Create your first AI voice agent to answer calls with Saudi dialect.",
              )}
            </p>
          </div>
          {manage && (
            <Button asChild size="sm" className="gap-2 w-full sm:w-auto">
              <Link href="/dashboard/agents/new">
                <Plus className="w-4 h-4" />
                <span>{t("voice.agents.new", "Create your first agent")}</span>
              </Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {agents.map((agent) => {
            const voice = voices.find((v) => v.voice_id === agent.voice_id);

            return (
              <div
                key={agent.agent_id}
                data-testid="agent-card"
                className={cn(
                  "flex flex-col justify-between space-y-4 rounded-2xl border bg-card p-5 shadow-xs transition-all hover:shadow-sm",
                  agent.is_default ? "border-primary/50 ring-1 ring-primary/20" : "border-border",
                  !agent.is_active && "bg-muted/20",
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3
                          className={cn(
                            "truncate text-base font-bold",
                            agent.is_active ? "text-foreground" : "text-muted-foreground",
                          )}
                        >
                          {agent.name}
                        </h3>
                        {agent.is_default && (
                          <span
                            title={t("voice.agents.default", "Default Agent")}
                            className="shrink-0 text-primary"
                          >
                            <Star className="h-4 w-4 fill-primary" />
                          </span>
                        )}
                        {!agent.is_active && (
                          <Badge variant="outline" className="shrink-0 px-1.5 py-0 text-[10px]">
                            {t("voice.agents.inactive", "Inactive")}
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 mt-1">
                        <Badge variant="secondary" className="text-[10px] py-0 px-1.5 font-medium">
                          {t(
                            `voice.agents.languages.${agent.language}`,
                            agent.language.toUpperCase(),
                          )}
                        </Badge>
                        {agent.dialect && (
                          <Badge variant="outline" className="text-[10px] py-0 px-1.5">
                            {t(`voice.agents.dialects.${agent.dialect}`, agent.dialect)}
                          </Badge>
                        )}
                        {voice && (
                          <span className="text-[11px] text-muted-foreground">· {voice.name}</span>
                        )}
                      </div>
                    </div>

                    {manage && (
                      <Switch
                        checked={agent.is_active}
                        onCheckedChange={(c) => handleToggleActive(agent, c)}
                        disabled={togglingId === agent.agent_id}
                        aria-label={t("voice.agents.active", "Active")}
                      />
                    )}
                  </div>

                  {/* Greeting snippet - only display if non-empty */}
                  {agent.greeting?.trim() ? (
                    <p className="text-xs text-muted-foreground line-clamp-2 italic">
                      &ldquo;{agent.greeting.trim()}&rdquo;
                    </p>
                  ) : null}

                  {/* Linked docs and tools counters */}
                  <div className="flex items-center gap-4 text-xs text-muted-foreground pt-2 border-t border-border">
                    <div className="flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      <span>
                        {t("voice.agents.docsCount", "{{count}} docs", {
                          count: agent.document_ids.length,
                        })}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Wrench className="w-3.5 h-3.5" />
                      <span>
                        {t("voice.agents.toolsCount", "{{count}} tools", {
                          count: agent.tool_ids.length,
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions bottom bar */}
                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs gap-1.5"
                    onClick={() => setTestingAgent(agent)}
                  >
                    <Radio className="w-3.5 h-3.5 text-primary" />
                    <span>{t("voice.agents.testCall", "Test call")}</span>
                  </Button>

                  <div className="flex items-center gap-1">
                    {manage && (
                      <Button
                        variant="ghost"
                        size="icon"
                        asChild
                        className="h-8 w-8"
                        aria-label={t("voice.agents.edit", "Edit Agent")}
                      >
                        <Link href={`/dashboard/agents/${agent.agent_id}`}>
                          <Edit className="w-3.5 h-3.5" />
                        </Link>
                      </Button>
                    )}

                    {manage && !agent.is_default && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeletingAgent(agent)}
                        className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        aria-label={t("voice.agents.delete", "Delete Agent")}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Test Call Dialog */}
      <TestCallDialog
        agent={testingAgent || undefined}
        open={!!testingAgent}
        onOpenChange={(val) => !val && setTestingAgent(null)}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deletingAgent} onOpenChange={(val) => !val && setDeletingAgent(null)}>
        <DialogContent className="w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto bg-card text-card-foreground border-border dark:border-border/80 p-4 sm:p-6 sm:rounded-2xl">
          <DialogHeader>
            <div className="mb-1 flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <DialogTitle>{t("voice.agents.delete", "Delete Agent")}</DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground">
              {t(
                "voice.agents.deleteConfirm",
                "Are you sure you want to delete {{name}}? Calls routing to this agent will fallback to the default agent.",
                { name: deletingAgent?.name },
              )}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingAgent(null)}
              disabled={isDeleting}
              className="w-full sm:w-auto"
            >
              {t("common.cancel", "Cancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="gap-2 w-full sm:w-auto"
            >
              {isDeleting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{t("common.delete", "Delete")}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
