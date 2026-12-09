"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link2, Loader2, Save } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Label,
  Switch,
  Textarea,
  toast,
} from "@ahmedashrafgaber2018/ui";
import { queryKeys } from "@/lib/queryKeys";
import {
  fetchAgentZoho,
  fetchZohoStatus,
  updateAgentZoho,
  type AgentZohoConfig,
} from "@/services/voiceExtrasService";
import { ApiError } from "@/lib/api";

export function AgentZohoCard({ agentId }: { agentId: string }) {
  const { t } = useTranslation();
  const qc = useQueryClient();

  const zohoStatus = useQuery({
    queryKey: queryKeys.voice.zoho(),
    queryFn: fetchZohoStatus,
    retry: false,
  });

  const agentZoho = useQuery({
    queryKey: queryKeys.voice.agentZoho(agentId),
    queryFn: () => fetchAgentZoho(agentId),
    enabled: Boolean(zohoStatus.data?.connected),
    retry: false,
  });

  const [form, setForm] = React.useState<AgentZohoConfig>({
    enabled: false,
    crm_enabled: false,
    crm_description: "",
    desk_enabled: false,
    desk_description: "",
  });

  React.useEffect(() => {
    if (agentZoho.data) {
      setForm({
        enabled: Boolean(agentZoho.data.enabled),
        crm_enabled: Boolean(agentZoho.data.crm_enabled),
        crm_description: agentZoho.data.crm_description ?? "",
        desk_enabled: Boolean(agentZoho.data.desk_enabled),
        desk_description: agentZoho.data.desk_description ?? "",
      });
    }
  }, [agentZoho.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      updateAgentZoho(agentId, {
        enabled: form.enabled,
        crm_enabled: form.crm_enabled,
        crm_description: form.crm_description?.trim() || null,
        desk_enabled: form.desk_enabled,
        desk_description: form.desk_description?.trim() || null,
      }),
    onSuccess: () => {
      toast.success(t("voice.zoho.agentSaved", "Agent Zoho settings saved"));
      qc.invalidateQueries({ queryKey: queryKeys.voice.agentZoho(agentId) });
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : t("common.somethingWentWrong", "Save failed");
      toast.error(msg);
    },
  });

  if (!zohoStatus.data?.connected) return null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Link2 className="h-4 w-4 text-primary" />
              {t("voice.zoho.agentTitle", "Zoho CRM & Desk for this Agent")}
            </CardTitle>
            <CardDescription className="text-xs mt-1">
              {t(
                "voice.zoho.agentDesc",
                "Control which Zoho modules this agent can use during calls (descriptions: 10–500 characters).",
              )}
            </CardDescription>
          </div>
          <Switch
            checked={form.enabled}
            onCheckedChange={(v) => setForm((p) => ({ ...p, enabled: v }))}
          />
        </div>
      </CardHeader>
      {form.enabled ? (
        <CardContent className="space-y-4">
          <div className="space-y-2 rounded-lg border p-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">Zoho CRM</Label>
              <Switch
                checked={Boolean(form.crm_enabled)}
                onCheckedChange={(v) => setForm((p) => ({ ...p, crm_enabled: v }))}
              />
            </div>
            {form.crm_enabled ? (
              <Textarea
                rows={2}
                maxLength={500}
                value={form.crm_description ?? ""}
                onChange={(e) => setForm((p) => ({ ...p, crm_description: e.target.value }))}
                placeholder={t(
                  "voice.zoho.crmPlaceholder",
                  "Describe when this agent should look up or update CRM leads/contacts (10–500 chars)...",
                )}
              />
            ) : null}
          </div>

          <div className="space-y-2 rounded-lg border p-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">Zoho Desk</Label>
              <Switch
                checked={Boolean(form.desk_enabled)}
                onCheckedChange={(v) => setForm((p) => ({ ...p, desk_enabled: v }))}
              />
            </div>
            {form.desk_enabled ? (
              <Textarea
                rows={2}
                maxLength={500}
                value={form.desk_description ?? ""}
                onChange={(e) => setForm((p) => ({ ...p, desk_description: e.target.value }))}
                placeholder={t(
                  "voice.zoho.deskPlaceholder",
                  "Describe when this agent should create or check Zoho Desk support tickets (10–500 chars)...",
                )}
              />
            ) : null}
          </div>

          <div className="flex justify-end">
            <Button size="sm" disabled={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
              {saveMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 me-1.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5 me-1.5" />
              )}
              {t("common.save", "Save Zoho Settings")}
            </Button>
          </div>
        </CardContent>
      ) : null}
    </Card>
  );
}
