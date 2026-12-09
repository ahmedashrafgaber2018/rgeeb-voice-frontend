"use client";

import * as React from "react";
import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import {
  Wrench,
  Plus,
  Edit,
  Trash2,
  Play,
  AlertTriangle,
  Loader2,
  ExternalLink,
  Code2,
  Sparkles,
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
import { ToolTestConsole } from "@/components/voice/ToolTestConsole";
import { useVoiceTools, useVoiceTenant, useVoiceMutations } from "@/services/voice/queries";
import { useVoicePermission } from "@/hooks/useVoicePermission";
import { testVoiceTool, voiceErrorMessage } from "@/services/voiceService";
import { VOICE_PLANS } from "@/lib/voice/plans";
import { queryKeys } from "@/lib/queryKeys";
import { toast } from "sonner";
import type { VoiceTool, VoiceToolTestInput } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

const METHOD_TONES: Record<string, string> = {
  GET: "bg-status-info/10 text-status-info border-status-info/20",
  POST: "bg-status-success/10 text-status-success border-status-success/20",
  PUT: "bg-status-warning/10 text-status-warning border-status-warning/20",
  PATCH: "bg-primary/10 text-primary border-primary/20",
  DELETE: "bg-destructive/10 text-destructive border-destructive/20",
};

export default function ToolsListView() {
  const { t } = useTranslation();
  const { manage } = useVoicePermission();
  const qc = useQueryClient();

  const [testingTool, setTestingTool] = useState<VoiceTool | null>(null);
  const [deletingTool, setDeletingTool] = useState<VoiceTool | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const { data: tenant, isLoading: isTenantLoading, error: tenantError } = useVoiceTenant();

  const {
    data: tools = [],
    isLoading: isToolsLoading,
    error: toolsError,
    refetch: refetchTools,
  } = useVoiceTools();

  const { updateTool, deleteTool } = useVoiceMutations();

  if (isTenantLoading || isToolsLoading) {
    return <PageLoadingSkeleton />;
  }

  if (tenantError || toolsError || !tenant) {
    return (
      <TranslatedErrorFallback
        error={((tenantError || toolsError) as Error) || new Error("Failed to load tools")}
        reset={() => refetchTools()}
      />
    );
  }

  const maxToolsAllowed = tenant.limits?.max_tools ?? VOICE_PLANS[tenant.plan]?.tools ?? null;
  const isToolLimitReached = maxToolsAllowed !== null && tools.length >= maxToolsAllowed;

  const handleToggleActive = async (tool: VoiceTool, nextActive: boolean) => {
    if (!manage || togglingId) return;
    setTogglingId(tool.tool_id);
    try {
      await updateTool.mutateAsync({
        id: tool.tool_id,
        input: { is_active: nextActive },
      });
      await qc.invalidateQueries({ queryKey: queryKeys.voice.tools() });
      toast.success(
        nextActive
          ? t("voice.tools.activated", "Tool activated")
          : t("voice.tools.deactivated", "Tool deactivated"),
      );
    } catch (err: unknown) {
      const msg = voiceErrorMessage(err, (k, d) => t(k, d));
      toast.error(msg);
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTool) return;
    setIsDeleting(true);
    try {
      await deleteTool.mutateAsync(deletingTool.tool_id);
      await qc.invalidateQueries({ queryKey: queryKeys.voice.tools() });
      await qc.invalidateQueries({ queryKey: queryKeys.voice.agents() });
      toast.success(t("voice.tools.deleted", "Tool deleted successfully"));
      setDeletingTool(null);
    } catch (err: unknown) {
      const msg = voiceErrorMessage(err, (k, d) => t(k, d));
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleRunTest = async (args: VoiceToolTestInput) => {
    if (!testingTool) throw new Error("No tool selected");
    return testVoiceTool(testingTool.tool_id, args);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {t("voice.tools.title", "Integration Tools")}
            </h1>
            <Badge
              variant="outline"
              className={cn(
                "text-xs tabular-nums",
                isToolLimitReached && "border-status-warning/40 text-status-warning",
              )}
            >
              {tools.length}
              {maxToolsAllowed !== null ? ` / ${maxToolsAllowed}` : ""}
            </Badge>
          </div>
          <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
            {t(
              "voice.tools.subtitle",
              "Connect REST APIs (POS, order status, bookings) for your agent to trigger during calls.",
            )}
          </p>
        </div>

        {manage && (
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {isToolLimitReached ? (
              <Button size="sm" asChild className="gap-2 w-full sm:w-auto">
                <Link href="/dashboard/usage">
                  <Sparkles className="w-4 h-4" />
                  <span>{t("voice.tools.upgradeForMore", "Upgrade for more tools")}</span>
                </Link>
              </Button>
            ) : (
              <Button size="sm" asChild className="gap-2 w-full sm:w-auto">
                <Link href="/dashboard/tools/new">
                  <Plus className="w-4 h-4" />
                  <span>{t("voice.tools.new", "New Tool")}</span>
                </Link>
              </Button>
            )}
          </div>
        )}
      </div>

      {manage && isToolLimitReached && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-status-warning/30 bg-status-warning/10 px-3 py-2.5 text-xs sm:text-sm text-foreground"
        >
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-status-warning" />
          <span>
            {t("voice.tools.limitReached", "Tool limit reached for your plan.")}{" "}
            <span className="text-muted-foreground">
              ({t(`voice.plans.${tenant.plan}`, tenant.plan)} · {tools.length}/{maxToolsAllowed})
            </span>
          </span>
        </div>
      )}

      {/* Tools List */}
      {tools.length === 0 ? (
        <div className="p-8 sm:p-12 text-center rounded-2xl border border-dashed border-border/80 dark:border-border/60 bg-card/60 dark:bg-card/40 space-y-4">
          <Wrench className="w-12 h-12 text-muted-foreground/60 mx-auto" />
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="font-bold text-base text-foreground">
              {t("voice.tools.noTools", "No integration tools created yet")}
            </h3>
            <p className="text-xs text-muted-foreground">
              {t(
                "voice.tools.noToolsHint",
                "Create HTTP tools so callers can query live orders, appointments, or products.",
              )}
            </p>
          </div>
          {manage && (
            <Button asChild size="sm" className="gap-2 w-full sm:w-auto">
              <Link href="/dashboard/tools/new">
                <Plus className="w-4 h-4" />
                <span>{t("voice.tools.new", "Create your first tool")}</span>
              </Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <div
              key={tool.tool_id}
              data-testid="tool-card"
              className={cn(
                "p-5 rounded-2xl border border-border bg-card flex flex-col justify-between space-y-4 shadow-xs transition-colors hover:border-primary/30",
                !tool.is_active && "bg-muted/30",
              )}
            >
              <div className={cn("space-y-3", !tool.is_active && "opacity-70")}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className={cn(
                          "font-mono text-[10px] font-bold py-0 px-1.5",
                          METHOD_TONES[tool.method] || "",
                        )}
                      >
                        {tool.method}
                      </Badge>
                      <h3
                        className="font-bold text-sm text-foreground font-mono truncate"
                        dir="ltr"
                      >
                        {tool.name}
                      </h3>
                      {!tool.is_active && (
                        <Badge variant="outline" className="text-[10px] py-0 px-1.5 shrink-0">
                          {t("voice.agents.inactive", "Inactive")}
                        </Badge>
                      )}
                    </div>

                    <p
                      className="text-xs text-muted-foreground font-mono mt-1 truncate text-start"
                      dir="ltr"
                      title={tool.url}
                    >
                      {tool.url}
                    </p>
                  </div>

                  {manage && (
                    <Switch
                      checked={tool.is_active}
                      disabled={togglingId === tool.tool_id}
                      onCheckedChange={(c) => handleToggleActive(tool, c)}
                      aria-label={t("voice.tools.active", "Tool Active")}
                    />
                  )}
                </div>

                <p className="text-xs text-muted-foreground line-clamp-2" dir="auto">
                  {tool.description}
                </p>

                <div className="flex items-center gap-3 text-xs text-muted-foreground pt-2 border-t border-border">
                  <span>
                    <span className="font-mono tabular-nums">{tool.params.length}</span>{" "}
                    {t("voice.tools.params", "params")}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{t(`voice.tools.auth.${tool.auth.type}`, tool.auth.type)}</span>
                </div>
              </div>

              {/* Actions bottom bar */}
              <div className="flex items-center justify-between pt-2 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs gap-1.5"
                  onClick={() => setTestingTool(tool)}
                >
                  <Play className="w-3.5 h-3.5 fill-primary text-primary" />
                  <span>{t("voice.tools.test", "Test")}</span>
                </Button>

                <div className="flex items-center gap-1">
                  {manage && (
                    <Button
                      variant="ghost"
                      size="icon"
                      asChild
                      className="h-8 w-8"
                      aria-label={t("voice.tools.edit", "Edit Tool")}
                    >
                      <Link href={`/dashboard/tools/${tool.tool_id}`}>
                        <Edit className="w-3.5 h-3.5" />
                      </Link>
                    </Button>
                  )}

                  {manage && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeletingTool(tool)}
                      className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                      aria-label={t("voice.tools.delete", "Delete Tool")}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Test Tool Modal */}
      <Dialog open={!!testingTool} onOpenChange={(val) => !val && setTestingTool(null)}>
        <DialogContent className="max-w-xl sm:rounded-2xl p-0 overflow-hidden">
          {testingTool && <ToolTestConsole tool={testingTool} onRun={handleRunTest} />}
        </DialogContent>
      </Dialog>

      {/* Delete Tool Confirmation */}
      <Dialog open={!!deletingTool} onOpenChange={(val) => !val && setDeletingTool(null)}>
        <DialogContent className="w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto bg-card text-card-foreground border-border dark:border-border/80 p-4 sm:p-6 sm:rounded-2xl">
          <DialogHeader>
            <div className="flex items-center gap-2 text-destructive mb-1">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <DialogTitle>{t("voice.tools.delete", "Delete Tool")}</DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground">
              {t(
                "voice.tools.deleteConfirm",
                "Are you sure you want to delete {{name}}? Any agent referencing this tool will no longer be able to execute it.",
                { name: deletingTool?.name },
              )}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingTool(null)}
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
