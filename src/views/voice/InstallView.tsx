"use client";

import * as React from "react";
import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { Code, KeyRound, Eye, Plus } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import { PageLoadingSkeleton } from "@/components/dashboard/loading-skeleton";
import TranslatedErrorFallback from "@/components/dashboard/TranslatedErrorFallback";
import { SnippetBox } from "@/components/voice/SnippetBox";
import { WidgetCustomizer, type WidgetCustomizerValue } from "@/components/voice/WidgetCustomizer";
import { WidgetPreview } from "@/components/voice/WidgetPreview";
import { KeysTable } from "@/components/voice/KeysTable";
import { CreateKeyDialog } from "@/components/voice/CreateKeyDialog";
import {
  useWidgetSnippet,
  useVoiceTenant,
  useVoiceAgents,
  useVoiceMutations,
} from "@/services/voice/queries";
import { useVoicePermission } from "@/hooks/useVoicePermission";
import { buildSnippet, extractKeyFromSnippet } from "@/lib/voice/snippet";
import { queryKeys } from "@/lib/queryKeys";
import { voiceErrorMessage } from "@/services/voiceService";
import { toast } from "sonner";
import { cn } from "@ahmedashrafgaber2018/ui";

export default function InstallView() {
  const { t } = useTranslation();
  const { manage } = useVoicePermission();
  const qc = useQueryClient();

  const [createKeyOpen, setCreateKeyOpen] = useState(false);

  const {
    data: snippetData,
    isLoading: isSnippetLoading,
    error: snippetError,
  } = useWidgetSnippet();

  const {
    data: tenant,
    isLoading: isTenantLoading,
    error: tenantError,
    refetch: refetchTenant,
  } = useVoiceTenant();

  const { data: agentsData, isLoading: isAgentsLoading } = useVoiceAgents();
  const { updateKey, revokeKey } = useVoiceMutations();

  const agents = agentsData?.agents || [];
  const defaultAgent = agents.find((a) => a.is_default) || agents[0];

  // Customizer state
  const [config, setConfig] = useState<WidgetCustomizerValue>({
    agentId: defaultAgent?.agent_id,
    lang: "ar",
    theme: "#FE9920",
    position: "bottom-right",
    title: "Rgeeb Voice",
    greeting: "Talk with our AI assistant",
  });

  // Extract key prefix or key from snippet data or fallback to first active tenant key
  const activeKey = tenant?.keys?.find((k) => !k.revoked_at);
  const serverKey = snippetData?.snippet
    ? extractKeyFromSnippet(snippetData.snippet) || activeKey?.prefix || "pk_live_preview"
    : activeKey?.prefix || "pk_live_preview";

  const scriptUrl =
    snippetData?.script_url ||
    process.env.NEXT_PUBLIC_VOICE_WIDGET_URL ||
    "https://voice-runtime.rgeeb.com/widget.js";

  // Re-generate live customized snippet
  const customizedSnippet = useMemo(() => {
    return buildSnippet({
      scriptUrl,
      key: serverKey,
      agentId: config.agentId,
      lang: config.lang,
      theme: config.theme,
      position: config.position,
      title: config.title,
      greeting: config.greeting,
    });
  }, [scriptUrl, serverKey, config]);

  if (isTenantLoading || isSnippetLoading || isAgentsLoading) {
    return <PageLoadingSkeleton />;
  }

  if (tenantError || !tenant) {
    return (
      <TranslatedErrorFallback
        error={(tenantError as Error) || new Error("Failed to load tenant")}
        reset={() => refetchTenant()}
      />
    );
  }

  const handleEditDomains = async (keyId: string, domains: string[]) => {
    try {
      await updateKey.mutateAsync({ id: keyId, input: { allowed_domains: domains } });
      await qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
      toast.success(t("voice.install.domainsSaved", "Domains updated successfully"));
    } catch (err: unknown) {
      const msg = voiceErrorMessage(err, (k, d) => t(k, d));
      toast.error(msg);
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    try {
      await revokeKey.mutateAsync(keyId);
      await qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
      toast.success(t("voice.install.keyRevoked", "Key revoked successfully"));
    } catch (err: unknown) {
      const msg = voiceErrorMessage(err, (k, d) => t(k, d));
      toast.error(msg);
    }
  };

  const isWidgetLive = tenant.status === "active";

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center flex-wrap gap-2 mb-1.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {t("voice.install.title", "Widget Installation & API Keys")}
            </h1>
            <Badge
              variant="outline"
              className={cn(
                "text-xs shrink-0 font-medium",
                isWidgetLive
                  ? "bg-status-success/10 text-status-success border-status-success/20"
                  : "bg-destructive/10 text-destructive border-destructive/20",
              )}
            >
              {isWidgetLive
                ? t("voice.install.status.live", "Live on your site")
                : t("voice.install.status.disabled", "Widget disabled")}
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
            {t(
              "voice.install.subtitle",
              "Embed our lightweight script tag or manage domain-whitelisted publishable keys",
            )}
          </p>
        </div>

        {manage && (
          <Button
            type="button"
            size="sm"
            onClick={() => setCreateKeyOpen(true)}
            className="gap-2 w-full sm:w-auto shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>{t("voice.install.createKey", "New Publishable Key")}</span>
          </Button>
        )}
      </div>

      {/* Snippet box & Live Preview grid */}
      <div className="grid gap-6 xl:grid-cols-12 items-start">
        <div className="space-y-6 xl:col-span-7">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Code className="w-4 h-4 text-primary" />
              <h2 className="font-bold text-base text-foreground">
                {t("voice.install.snippet", "Integration Code")}
              </h2>
            </div>
            <SnippetBox code={customizedSnippet} />
          </div>

          <WidgetCustomizer value={config} onChange={setConfig} agents={agents} />
        </div>

        <div className="space-y-2 xl:col-span-5 xl:sticky xl:top-6">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-primary" />
            <h2 className="font-bold text-base text-foreground">
              {t("voice.install.preview", "Live Preview & Sandbox")}
            </h2>
          </div>

          <WidgetPreview
            agentId={config.agentId || defaultAgent?.agent_id || ""}
            config={config}
            testKey={snippetData?.test_key || undefined}
            height={480}
          />
        </div>
      </div>

      {/* API Keys Table */}
      <div className="space-y-3 pt-4 border-t border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-primary" />
            <h2 className="font-bold text-base text-foreground">
              {t("voice.install.keys", "Publishable API Keys")}
            </h2>
          </div>
        </div>

        <KeysTable
          keys={tenant.keys || []}
          canManage={manage}
          onEditDomains={handleEditDomains}
          onRevoke={handleRevokeKey}
        />
      </div>

      <CreateKeyDialog open={createKeyOpen} onOpenChange={setCreateKeyOpen} />
    </div>
  );
}
