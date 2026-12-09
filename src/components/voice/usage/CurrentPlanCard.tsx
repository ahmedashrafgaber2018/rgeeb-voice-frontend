"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { ArrowUpRight } from "lucide-react";
import { Badge, Button, cn } from "@ahmedashrafgaber2018/ui";
import { VOICE_PLANS } from "@/lib/voice/plans";
import { formatDateTime, voiceLocale } from "@/lib/voice/format";
import { isAr } from "@/lib/i18n";
import type { VoiceTenant } from "@/types/voice";

export interface CurrentPlanCardProps {
  tenant?: VoiceTenant;
  minutesIncluded: number;
  periodEnd: string;
  canManage: boolean;
  onChangePlan: () => void;
}

export function CurrentPlanCard({
  tenant,
  minutesIncluded,
  periodEnd,
  canManage,
  onChangePlan,
}: CurrentPlanCardProps) {
  const { t, i18n } = useTranslation();
  const isArabic = isAr(i18n);
  const planDetails = tenant ? VOICE_PLANS[tenant.plan] : null;

  return (
    <div className="p-6 rounded-2xl border border-border bg-card flex flex-col justify-between space-y-5 shadow-xs">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            {t("voice.market.currentPlan", "Current Plan")}
          </span>
          <Badge
            variant="outline"
            className="capitalize font-semibold text-primary border-primary/30 bg-primary/5"
          >
            {tenant?.plan
              ? t(`voice.plans.${tenant.plan}`, { defaultValue: tenant.plan })
              : "—"}
          </Badge>
        </div>

        <div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-bold tracking-tight text-foreground tabular-nums">
              {planDetails?.priceSar || "0"}
            </span>
            <span className="text-xs font-semibold text-muted-foreground">
              {t("common.sarPerMonth", "SAR / mo")}
            </span>
          </div>
          <p
            className={cn(
              "text-xs mt-1",
              tenant?.status === "active" ? "text-status-success" : "text-status-warning",
            )}
          >
            {tenant?.status
              ? t(`voice.status.${tenant.status}`, { defaultValue: tenant.status })
              : "—"}
          </p>
        </div>
      </div>

      <div className="space-y-2 pt-4 border-t border-border text-xs text-muted-foreground">
        <div className="flex justify-between">
          <span>{t("voice.market.includedMinutes", "Included Minutes")}</span>
          <span className="font-semibold text-foreground">
            {minutesIncluded.toLocaleString(voiceLocale(isArabic))}
          </span>
        </div>
        <div className="flex justify-between">
          <span>{t("voice.tenant.concurrent", "Max Concurrent Calls")}</span>
          <span className="font-semibold text-foreground">
            {tenant?.limits.max_concurrent_calls ?? 1}
          </span>
        </div>
        <div className="flex justify-between">
          <span>{t("voice.tenant.renewsOn", "Period Ends")}</span>
          <span className="font-semibold text-foreground">
            {formatDateTime(periodEnd, isArabic ? "ar-SA" : "en-US")}
          </span>
        </div>
      </div>

      {canManage && (
        <Button
          type="button"
          onClick={onChangePlan}
          className="w-full h-9 text-xs gap-1.5"
        >
          <ArrowUpRight className="w-3.5 h-3.5" />
          <span>{t("voice.market.upgradePlan", "Change Plan")}</span>
        </Button>
      )}
    </div>
  );
}
