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
  Input,
  toast,
} from "@ahmedashrafgaber2018/ui";
import { queryKeys } from "@/lib/queryKeys";
import {
  fetchAgentZoho,
  fetchZohoStatus,
  updateAgentZoho,
  type ZohoModuleKey,
} from "@/services/voiceExtrasService";
import { ApiError } from "@/lib/api";

const ALL_MODULES: Array<{ key: ZohoModuleKey; label: string; isDesk?: boolean }> = [
  { key: "zoho_crm_lead", label: "Zoho CRM — Create Lead" },
  { key: "zoho_crm_lookup", label: "Zoho CRM — Lookup Contact" },
  { key: "zoho_desk_ticket", label: "Zoho Desk — Create Ticket", isDesk: true },
  { key: "zoho_desk_lookup", label: "Zoho Desk — Lookup Ticket", isDesk: true },
];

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

  const [enabled, setEnabled] = React.useState(false);
  const [selected, setSelected] = React.useState<Record<ZohoModuleKey, { on: boolean; description: string }>>({
    zoho_crm_lead: { on: false, description: "" },
    zoho_crm_lookup: { on: false, description: "" },
    zoho_desk_ticket: { on: false, description: "" },
    zoho_desk_lookup: { on: false, description: "" },
  });

  React.useEffect(() => {
    if (agentZoho.data) {
      setEnabled(Boolean(agentZoho.data.enabled));
      const next = {
        zoho_crm_lead: { on: false, description: "" },
        zoho_crm_lookup: { on: false, description: "" },
        zoho_desk_ticket: { on: false, description: "" },
        zoho_desk_lookup: { on: false, description: "" },
      };
      for (const m of agentZoho.data.modules ?? []) {
        if (m.key in next) {
          next[m.key] = { on: true, description: m.description ?? "" };
        }
      }
      setSelected(next);
    }
  }, [agentZoho.data]);

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!enabled) {
        return updateAgentZoho(agentId, { enabled: false });
      }
      const modules = ALL_MODULES.filter((m) => selected[m.key]?.on).map((m) => ({
        key: m.key,
        description: selected[m.key].description.replace(/\s+/g, " ").trim(),
      }));
      return updateAgentZoho(agentId, { enabled: true, modules });
    },
    onSuccess: () => {
      toast.success(t("voice.zoho.agentSaved", "Agent Zoho settings saved"));
      qc.invalidateQueries({ queryKey: queryKeys.voice.agentZoho(agentId) });
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : t("errors.generic", "Save failed");
      toast.error(msg);
    },
  });

  if (!zohoStatus.data?.connected) return null;
  const deskReady = Boolean(zohoStatus.data?.desk_ready);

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
                "Control which Zoho modules this agent can use during calls (descriptions: 10–500 characters, one line).",
              )}
            </CardDescription>
          </div>
          <Switch checked={enabled} onCheckedChange={setEnabled} />
        </div>
      </CardHeader>
      {enabled ? (
        <CardContent className="space-y-3">
          {ALL_MODULES.map((mod) => {
            const disabledDesk = Boolean(mod.isDesk && !deskReady);
            const state = selected[mod.key];
            return (
              <div key={mod.key} className="space-y-2 rounded-lg border p-3">
                <div className="flex items-center justify-between gap-2">
                  <Label className="text-xs font-semibold">
                    {mod.label}
                    {disabledDesk ? " (Zoho Desk not ready)" : ""}
                  </Label>
                  <Switch
                    disabled={disabledDesk}
                    checked={state.on}
                    onCheckedChange={(v) =>
                      setSelected((p) => ({ ...p, [mod.key]: { ...p[mod.key], on: v } }))
                    }
                  />
                </div>
                {state.on ? (
                  <Input
                    maxLength={500}
                    value={state.description}
                    onChange={(e) =>
                      setSelected((p) => ({
                        ...p,
                        [mod.key]: { ...p[mod.key], description: e.target.value },
                      }))
                    }
                    placeholder={
                      mod.isDesk
                        ? t(
                            "voice.zoho.deskPlaceholder",
                            "When should the agent use this Desk action? (10–500 chars)",
                          )
                        : t(
                            "voice.zoho.crmPlaceholder",
                            "When should the agent use this CRM action? (10–500 chars)",
                          )
                    }
                  />
                ) : null}
              </div>
            );
          })}

          <div className="flex justify-end">
            <Button size="sm" disabled={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
              {saveMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 me-1.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5 me-1.5" />
              )}
              {t("common.save", "Save")}
            </Button>
          </div>
        </CardContent>
      ) : null}
    </Card>
  );
}
