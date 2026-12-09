"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Button,
} from "@ahmedashrafgaber2018/ui";
import type { VoicePlan } from "@/types/voice";

export interface UpgradeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentPlan?: VoicePlan | string;
  onUpgradeSuccess?: () => unknown;
}

/**
 * In the standalone Voice service, plan upgrades and renewals are managed by Rgeeb
 * account managers via the Admin Portal (`POST /api/admin/voice/tenants/{id}/plan`).
 */
export function UpgradeDialog({ open, onOpenChange, currentPlan }: UpgradeDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            {t("voice.upgrade.title", "Change or Renew Plan")}
          </DialogTitle>
          <DialogDescription>
            {t(
              "voice.upgrade.contactManager",
              "Plan upgrades, renewals, and minute quota changes are handled directly by your Rgeeb account manager.",
            )}
          </DialogDescription>
        </DialogHeader>
        {currentPlan ? (
          <div className="rounded-lg border bg-muted/40 p-3 text-sm">
            <span className="text-muted-foreground">{t("voice.usage.currentPlan", "Current plan")}: </span>
            <span className="font-semibold capitalize">{currentPlan}</span>
          </div>
        ) : null}
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>{t("common.close", "Close")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
