"use client";

import * as React from "react";
import { useState } from "react";
import dynamic from "next/dynamic";
import { useTranslation } from "react-i18next";
import { Sparkles } from "lucide-react";
import { Button, Skeleton } from "@ahmedashrafgaber2018/ui";
import { VoiceMinutesGauge } from "@/components/voice/VoiceMinutesGauge";
import { UsagePeriodPicker } from "@/components/voice/UsagePeriodPicker";
import { UpgradeDialog } from "@/components/voice/UpgradeDialog";
import { ScheduledDowngradeBanner } from "@/components/voice/usage/ScheduledDowngradeBanner";
import { CurrentPlanCard } from "@/components/voice/usage/CurrentPlanCard";
import { UsageBreakdownGrid } from "@/components/voice/usage/UsageBreakdownGrid";
import { VoiceSettingsForm } from "@/components/voice/usage/VoiceSettingsForm";
import { useVoiceUsage, useVoiceTenant, useVoiceMutations } from "@/services/voice/queries";
import { useVoicePermission } from "@/hooks/useVoicePermission";
import type { VoiceUsagePeriod } from "@/types/voice";

const DailyUsageChart = dynamic(
  () => import("@/components/voice/usage/DailyUsageChart").then((m) => m.DailyUsageChart),
  { ssr: false, loading: () => <Skeleton className="h-80 w-full rounded-2xl" /> },
);

export function UsageView() {
  const { t } = useTranslation();

  const { manage: canManage } = useVoicePermission();
  const [period, setPeriod] = useState<VoiceUsagePeriod>("current");
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const { data: tenant, isLoading: tenantLoading } = useVoiceTenant();
  const { data: usage, isLoading: usageLoading, refetch } = useVoiceUsage(period);
  const { updateTenant, cancelDowngrade } = useVoiceMutations();

  if (tenantLoading || usageLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-10 w-48 rounded-xl" />
          <Skeleton className="h-10 w-36 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="lg:col-span-2 h-64 rounded-2xl" />
        </div>
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    );
  }

  // Fallback defaults if usage is empty
  const minutesIncluded = usage?.minutes_included ?? tenant?.minutes_included ?? 0;
  const minutesUsed = usage?.minutes_used ?? tenant?.minutes_used ?? 0;
  const overageMinutes = usage?.overage_minutes ?? tenant?.overage_minutes ?? 0;
  const minutesLeft = Math.max(0, minutesIncluded - minutesUsed);
  const periodEnd = usage?.period_end ?? tenant?.period_end ?? new Date().toISOString();

  const chartData = (usage?.daily || []).map((d) => ({
    day: d.day.slice(5), // "MM-DD"
    minutes: d.minutes,
    calls: d.calls,
  }));

  return (
    <div className="space-y-8">
      {/* Header & Period Picker */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t("voice.usage.title", "Usage & Billing")}
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
            {t(
              "voice.usage.subtitle",
              "Track your monthly voice minutes consumption, daily trends, and plan configurations.",
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <UsagePeriodPicker period={period} onChange={setPeriod} />

          {canManage && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setUpgradeOpen(true)}
              className="h-9 text-xs gap-1.5 w-full sm:w-auto shrink-0 border-border dark:border-border/70"
            >
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span>{t("voice.market.upgradePlan", "Change Plan")}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Scheduled Downgrade Notice */}
      {tenant && (
        <ScheduledDowngradeBanner
          tenant={tenant}
          canManage={canManage}
          isCancelling={cancelDowngrade.isPending}
          onCancelDowngrade={() => cancelDowngrade.mutateAsync()}
          onCancelled={() => refetch()}
        />
      )}

      {/* Top Cards: Plan Card & Minutes Gauge */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <CurrentPlanCard
          tenant={tenant}
          minutesIncluded={minutesIncluded}
          periodEnd={periodEnd}
          canManage={canManage}
          onChangePlan={() => setUpgradeOpen(true)}
        />

        <div className="lg:col-span-2 p-6 rounded-2xl border border-border bg-card flex flex-col justify-center shadow-xs">
          <VoiceMinutesGauge
            minutesUsed={minutesUsed}
            minutesIncluded={minutesIncluded}
            minutesLeft={minutesLeft}
            overageMinutes={overageMinutes}
            overageAllowed={tenant?.overage_allowed ?? true}
            periodEnd={periodEnd}
            size="lg"
          />
        </div>
      </div>

      {/* Daily Consumption Chart */}
      <DailyUsageChart data={chartData} />

      {/* Outcome Distribution & Intent Breakdown Grid */}
      <UsageBreakdownGrid byOutcome={usage?.by_outcome} byIntent={usage?.by_intent} />

      {/* Tenant Voice Settings (Managers only) */}
      {canManage && (
        <VoiceSettingsForm
          tenant={tenant}
          isSaving={updateTenant.isPending}
          onSave={(payload) => updateTenant.mutateAsync(payload)}
        />
      )}

      {/* Upgrade Dialog */}
      {tenant && (
        <UpgradeDialog
          open={upgradeOpen}
          onOpenChange={setUpgradeOpen}
          currentPlan={tenant.plan}
          onUpgradeSuccess={() => refetch()}
        />
      )}
    </div>
  );
}

export default UsageView;
