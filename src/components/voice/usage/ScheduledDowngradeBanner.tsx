"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@ahmedashrafgaber2018/ui";
import { formatDateTime } from "@/lib/voice/format";
import { isScheduledDowngradeDue, voiceErrorMessage } from "@/services/voiceService";
import type { VoiceTenant } from "@/types/voice";

export interface ScheduledDowngradeBannerProps {
  tenant: VoiceTenant;
  canManage: boolean;
  isCancelling: boolean;
  onCancelDowngrade: () => Promise<unknown>;
  onCancelled: () => void;
}

export function ScheduledDowngradeBanner({
  tenant,
  canManage,
  isCancelling,
  onCancelDowngrade,
  onCancelled,
}: ScheduledDowngradeBannerProps) {
  const { t, i18n } = useTranslation();

  if (!tenant.scheduled_downgrade) return null;

  const isDue = isScheduledDowngradeDue(tenant);
  const targetPlan = t(
    `voice.plans.${tenant.scheduled_downgrade.plan}`,
    tenant.scheduled_downgrade.plan,
  );
  const effectiveDate = formatDateTime(tenant.scheduled_downgrade.effective_at, i18n.language);

  return (
    <div
      data-testid="scheduled-downgrade"
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-status-warning/10 border border-status-warning/25 text-xs text-foreground"
    >
      <div className="flex items-center gap-3">
        <AlertCircle className="w-5 h-5 text-status-warning shrink-0" />
        <div>
          <p className="font-semibold text-foreground">
            {isDue
              ? t("voice.usage.scheduledDowngradeDueTitle", "Plan change due — payment needed")
              : t("voice.usage.scheduledDowngradeTitle", "Scheduled Plan Downgrade")}
          </p>
          <p className="text-muted-foreground mt-0.5">
            {isDue
              ? t(
                  "voice.usage.scheduledDowngradeDueDesc",
                  "The {{plan}} plan is due since {{date}}. Calls are refused until you pay for it (see the banner above).",
                  { plan: targetPlan, date: effectiveDate },
                )
              : t(
                  "voice.usage.scheduledDowngradeDesc",
                  "Your plan will switch to {{plan}} at the end of the current billing cycle ({{date}}). Remaining minutes are preserved until then.",
                  { plan: targetPlan, date: effectiveDate },
                )}
          </p>
        </div>
      </div>

      {canManage && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isCancelling}
          onClick={async () => {
            try {
              await onCancelDowngrade();
              toast.success(
                t("voice.usage.downgradeCancelled", "Scheduled downgrade has been cancelled."),
              );
              onCancelled();
            } catch (e: unknown) {
              toast.error(voiceErrorMessage(e, (k, d) => t(k, d)));
            }
          }}
          className="text-xs h-8 border-status-warning/30 text-status-warning hover:bg-status-warning/15 hover:text-status-warning shrink-0"
        >
          {t("voice.usage.cancelDowngrade", "Cancel Downgrade")}
        </Button>
      )}
    </div>
  );
}
