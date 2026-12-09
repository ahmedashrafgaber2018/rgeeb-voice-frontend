"use client";

import * as React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@ahmedashrafgaber2018/ui";
import { Button } from "@ahmedashrafgaber2018/ui";
import { SecretField } from "@/components/voice/SecretField";
import { DomainsEditor } from "@/components/voice/DomainsEditor";
import { createVoiceKey, voiceErrorMessage } from "@/services/voiceService";
import { queryKeys } from "@/lib/queryKeys";
import { KeyRound, ShieldAlert, Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface CreateKeyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateKeyDialog({ open, onOpenChange }: CreateKeyDialogProps) {
  const { t } = useTranslation();
  const qc = useQueryClient();

  const [domains, setDomains] = useState<string[]>([]);
  const [isPending, setIsPending] = useState(false);
  const [createdKey, setCreatedKey] = useState<string | null>(null);

  const handleCreate = async () => {
    setIsPending(true);
    try {
      const result = await createVoiceKey({
        kind: "publishable",
        allowed_domains: domains,
      });

      // The full secret key is stored ONLY in local component state
      setCreatedKey(result.key);

      // Invalidate tenant cache (which updates the keys table without the secret)
      await qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
      toast.success(t("voice.install.keyCreated", "Publishable key generated"));
    } catch (err: unknown) {
      toast.error(voiceErrorMessage(err, (k, d) => t(k, d)));
    } finally {
      setIsPending(false);
    }
  };

  const handleClose = () => {
    // Hard security rule: clearing createdKey from state
    setCreatedKey(null);
    setDomains([]);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(val) => (!val ? handleClose() : onOpenChange(true))}>
      <DialogContent className="w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto sm:rounded-2xl dark:border-border/70 dark:bg-card">
        <DialogHeader>
          <div className="flex items-center gap-2.5 mb-1">
            <div
              className={cn(
                "w-9 h-9 rounded-full flex items-center justify-center transition-colors",
                createdKey
                  ? "bg-status-success/10 text-status-success"
                  : "bg-primary/10 text-primary",
              )}
            >
              {createdKey ? <Check className="w-5 h-5" /> : <KeyRound className="w-4 h-4" />}
            </div>
            <DialogTitle className="text-base sm:text-lg font-bold">
              {createdKey
                ? t("voice.install.newKeyTitle", "Publishable Key Created")
                : t("voice.install.createKey", "Create New Publishable Key")}
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
            {createdKey
              ? t(
                  "voice.install.newKeyDesc",
                  "Publishable key generated successfully. Use it to embed the voice widget on your website.",
                )
              : t(
                  "voice.install.createKeyHint",
                  "Publishable keys are safe to embed in your website widget snippet.",
                )}
          </DialogDescription>
        </DialogHeader>

        {createdKey ? (
          <div className="space-y-4 py-2">
            <div className="p-3.5 rounded-xl border border-status-warning/30 bg-status-warning/10 text-foreground text-xs flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0 text-status-warning mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold text-foreground">
                  {t("voice.install.securityNotice", "Security Notice")}
                </p>
                <p className="leading-relaxed">
                  {t(
                    "voice.install.newKeyWarning",
                    "Copy this key now. For security reasons it will only be shown once.",
                  )}
                </p>
              </div>
            </div>

            <SecretField
              id="new-publishable-key"
              label={t("voice.install.publishableKey", "Publishable API Key")}
              value={createdKey}
              oneTime={true}
            />

            <DialogFooter className="pt-2">
              <Button type="button" onClick={handleClose} className="w-full gap-2">
                <Check className="w-4 h-4" />
                <span>{t("common.done", "Done")}</span>
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t("voice.install.allowedDomains", "Allowed Domains (optional)")}
              </label>
              <p className="text-[11px] text-muted-foreground">
                {t(
                  "voice.install.domainsHint",
                  "Restricts widget calls to these website hostnames for security.",
                )}
              </p>
              <DomainsEditor value={domains} onChange={setDomains} />
            </div>

            <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isPending}
                className="w-full sm:w-auto dark:border-border/70"
              >
                {t("common.cancel", "Cancel")}
              </Button>
              <Button
                type="button"
                onClick={handleCreate}
                disabled={isPending}
                className="gap-2 w-full sm:w-auto"
              >
                {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{t("voice.install.generateKey", "Generate Key")}</span>
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
