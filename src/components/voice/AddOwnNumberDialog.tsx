"use client";

import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Loader2, Server, ShieldCheck } from "lucide-react";
import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  toast,
} from "@ahmedashrafgaber2018/ui";
import { SecretField } from "@/components/voice/SecretField";
import {
  addOwnPhoneNumber,
  assignPhoneNumberAgent,
  type AddOwnNumberResult,
} from "@/services/voiceExtrasService";
import { queryKeys } from "@/lib/queryKeys";
import { ApiError } from "@/lib/api";
import type { VoiceAgent } from "@/types/voice";

export interface AddOwnNumberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agents: VoiceAgent[];
}

export function AddOwnNumberDialog({ open, onOpenChange, agents }: AddOwnNumberDialogProps) {
  const { t } = useTranslation();
  const qc = useQueryClient();

  const [e164, setE164] = React.useState("");
  const [agentId, setAgentId] = React.useState<string>("none");
  const [addresses, setAddresses] = React.useState("");
  const [requireCredentials, setRequireCredentials] = React.useState(true);
  const [createdResult, setCreatedResult] = React.useState<AddOwnNumberResult | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      const allowed_addresses = addresses
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const created = await addOwnPhoneNumber({
        e164: e164.trim(),
        allowed_addresses: allowed_addresses.length > 0 ? allowed_addresses : undefined,
        require_credentials: requireCredentials,
      });
      if (agentId !== "none" && created?.id !== undefined) {
        await assignPhoneNumberAgent(created.id, agentId).catch(() => {});
      }
      return created;
    },
    onSuccess: (res) => {
      setCreatedResult(res);
      qc.invalidateQueries({ queryKey: queryKeys.voice.numbers() });
      toast.success(t("voice.numbers.ownAdded", "Phone number connected"));
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : t("common.somethingWentWrong", "Request failed");
      toast.error(msg);
    },
  });

  const handleClose = (next: boolean) => {
    if (!next) {
      setCreatedResult(null);
      setE164("");
      setAddresses("");
      setAgentId("none");
    }
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Server className="h-5 w-5 text-primary" />
            {t("voice.numbers.addOwnTitle", "Connect Your Own Phone Number (Inbound SIP)")}
          </DialogTitle>
          <DialogDescription>
            {t(
              "voice.numbers.addOwnDesc",
              "Route calls from your carrier to a Voice agent (available on Growth & Scale plans, up to 3 numbers).",
            )}
          </DialogDescription>
        </DialogHeader>

        {createdResult ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                {t(
                  "voice.numbers.sipOneTimeNotice",
                  "Copy these SIP credentials now. The password is shown once and cannot be retrieved later.",
                )}
              </span>
            </div>

            {createdResult.sip?.origination_uri ? (
              <div className="space-y-1">
                <Label>{t("voice.numbers.originationUri", "SIP Origination URI")}</Label>
                <Input readOnly value={createdResult.sip.origination_uri} className="font-mono text-xs" />
              </div>
            ) : null}

            {createdResult.sip?.auth_username ? (
              <div className="space-y-1">
                <Label>{t("voice.numbers.sipUsername", "SIP Username")}</Label>
                <Input readOnly value={createdResult.sip.auth_username} className="font-mono text-xs" />
              </div>
            ) : null}

            {createdResult.sip?.auth_password ? (
              <SecretField
                id="sip-auth-password"
                label={t("voice.numbers.sipPassword", "SIP Password")}
                value={createdResult.sip.auth_password}
                oneTime
                disabled
              />
            ) : null}

            <DialogFooter>
              <Button onClick={() => handleClose(false)}>{t("common.done", "Done")}</Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t("voice.numbers.e164", "Phone number (E.164)")}</Label>
              <Input
                value={e164}
                onChange={(e) => setE164(e.target.value)}
                placeholder="+966115550100"
                dir="ltr"
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t("voice.numbers.assignAgent", "Assign to agent (optional)")}</Label>
              <Select value={agentId} onValueChange={setAgentId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t("common.none", "Unassigned")}</SelectItem>
                  {agents.map((a) => (
                    <SelectItem key={a.agent_id} value={a.agent_id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{t("voice.numbers.allowedIps", "Allowed carrier IP/CIDR addresses (optional)")}</Label>
              <Textarea
                rows={2}
                dir="ltr"
                value={addresses}
                onChange={(e) => setAddresses(e.target.value)}
                placeholder="203.0.113.10/32"
              />
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="sip-require-creds"
                checked={requireCredentials}
                onCheckedChange={(v) => setRequireCredentials(Boolean(v))}
              />
              <Label htmlFor="sip-require-creds" className="text-xs cursor-pointer">
                {t("voice.numbers.requireCreds", "Require SIP username & password authentication")}
              </Label>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => handleClose(false)}>
                {t("common.cancel", "Cancel")}
              </Button>
              <Button
                disabled={!e164.trim() || mutation.isPending}
                onClick={() => mutation.mutate()}
              >
                {mutation.isPending ? <Loader2 className="h-4 w-4 me-1.5 animate-spin" /> : null}
                {t("voice.numbers.connectOwn", "Connect Number")}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
