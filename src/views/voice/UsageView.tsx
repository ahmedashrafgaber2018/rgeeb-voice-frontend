"use client";

import * as React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  TrendingUp,
  Settings,
  Sparkles,
  ArrowUpRight,
  PieChart as PieChartIcon,
  Loader2,
  Save,
  AlertCircle,
} from "lucide-react";
import { voiceErrorMessage, isScheduledDowngradeDue } from "@/services/voiceService";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import { Switch } from "@ahmedashrafgaber2018/ui";
import { Label } from "@ahmedashrafgaber2018/ui";
import { Input } from "@ahmedashrafgaber2018/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ahmedashrafgaber2018/ui";
import { Skeleton } from "@ahmedashrafgaber2018/ui";
import { VoiceMinutesGauge } from "@/components/voice/VoiceMinutesGauge";
import { UsagePeriodPicker } from "@/components/voice/UsagePeriodPicker";
import { UpgradeDialog } from "@/components/voice/UpgradeDialog";
import { OutcomeChip } from "@/components/voice/OutcomeChip";
import { useVoiceUsage, useVoiceTenant, useVoiceMutations } from "@/services/voice/queries";
import { useVoicePermission } from "@/hooks/useVoicePermission";
import { VOICE_PLANS } from "@/lib/voice/plans";
import { formatDateTime, voiceLocale } from "@/lib/voice/format";
import { isAr } from "@/lib/i18n";
import { cn } from "@ahmedashrafgaber2018/ui";
import type {
  VoiceUsagePeriod,
  VoiceCallOutcome,
  VoiceTenantUpdate,
  VoiceLanguage,
} from "@/types/voice";
import { toast } from "sonner";

const TIMEZONES = [
  { value: "Asia/Riyadh", label: "Asia/Riyadh (GMT+3)" },
  { value: "Asia/Dubai", label: "Asia/Dubai (GMT+4)" },
  { value: "Africa/Cairo", label: "Africa/Cairo (GMT+3)" },
  { value: "UTC", label: "UTC (GMT+0)" },
  { value: "Europe/London", label: "Europe/London (GMT+1)" },
  { value: "America/New_York", label: "America/New_York (EST)" },
];

export function UsageView() {
  const { t, i18n } = useTranslation();
  const isArabic = isAr(i18n);

  const { manage: canManage } = useVoicePermission();
  const [period, setPeriod] = useState<VoiceUsagePeriod>("current");
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const { data: tenant, isLoading: tenantLoading } = useVoiceTenant();
  const {
    data: usage,
    isLoading: usageLoading,
    isError: usageError,
    refetch,
  } = useVoiceUsage(period);

  const { updateTenant, cancelDowngrade } = useVoiceMutations();

  // Settings form local state
  const [settingsForm, setSettingsForm] = useState<VoiceTenantUpdate>({
    language_default: tenant?.language_default ?? "ar",
    timezone: tenant?.timezone ?? "Asia/Riyadh",
    retention_days: tenant?.retention_days ?? 30,
    overage_allowed: tenant?.overage_allowed ?? true,
  });

  // Sync settings when tenant loads
  React.useEffect(() => {
    if (tenant) {
      setSettingsForm({
        language_default: tenant.language_default,
        timezone: tenant.timezone,
        retention_days: tenant.retention_days,
        overage_allowed: tenant.overage_allowed,
      });
    }
  }, [tenant]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;

    // Send only fields that actually changed (per backend Swagger contract: language_default, timezone, retention_days)
    const payload: VoiceTenantUpdate = {};
    if (tenant) {
      if (
        settingsForm.language_default &&
        settingsForm.language_default !== tenant.language_default
      ) {
        payload.language_default = settingsForm.language_default;
      }
      if (settingsForm.timezone && settingsForm.timezone !== tenant.timezone) {
        payload.timezone = settingsForm.timezone;
      }
      if (settingsForm.retention_days && settingsForm.retention_days !== tenant.retention_days) {
        payload.retention_days = settingsForm.retention_days;
      }
    } else {
      if (settingsForm.language_default) payload.language_default = settingsForm.language_default;
      if (settingsForm.timezone) payload.timezone = settingsForm.timezone;
      if (settingsForm.retention_days) payload.retention_days = settingsForm.retention_days;
    }

    if (Object.keys(payload).length === 0) {
      toast.info(t("common.noChanges", "No changes to save"));
      return;
    }

    try {
      await updateTenant.mutateAsync(payload);
      toast.success(t("voice.settings.saved", "Tenant settings saved successfully!"));
    } catch (err: unknown) {
      const msg = voiceErrorMessage(err, (k, d) => t(k, d));
      toast.error(msg);
    }
  };

  const planDetails = tenant ? VOICE_PLANS[tenant.plan] : null;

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

  // Daily trend data
  const chartData = (usage?.daily || []).map((d) => ({
    day: d.day.slice(5), // "MM-DD"
    minutes: d.minutes,
    calls: d.calls,
  }));

  // Outcome entries
  const outcomeEntries = Object.entries(usage?.by_outcome || {}) as Array<
    [VoiceCallOutcome, number]
  >;
  const totalCallsInPeriod = outcomeEntries.reduce((sum, [, count]) => sum + count, 0);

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

      {/* Scheduled Downgrade Notice (Migration 0018) */}
      {tenant?.scheduled_downgrade && (
        <div
          data-testid="scheduled-downgrade"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-status-warning/10 border border-status-warning/25 text-xs text-foreground"
        >
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-status-warning shrink-0" />
            <div>
              <p className="font-semibold text-foreground">
                {isScheduledDowngradeDue(tenant)
                  ? t("voice.usage.scheduledDowngradeDueTitle", "Plan change due — payment needed")
                  : t("voice.usage.scheduledDowngradeTitle", "Scheduled Plan Downgrade")}
              </p>
              <p className="text-muted-foreground mt-0.5">
                {isScheduledDowngradeDue(tenant)
                  ? t(
                      "voice.usage.scheduledDowngradeDueDesc",
                      "The {{plan}} plan is due since {{date}}. Calls are refused until you pay for it (see the banner above).",
                      {
                        plan: t(
                          `voice.plans.${tenant.scheduled_downgrade.plan}`,
                          tenant.scheduled_downgrade.plan,
                        ),
                        date: formatDateTime(
                          tenant.scheduled_downgrade.effective_at,
                          i18n.language,
                        ),
                      },
                    )
                  : t(
                      "voice.usage.scheduledDowngradeDesc",
                      "Your plan will switch to {{plan}} at the end of the current billing cycle ({{date}}). Remaining minutes are preserved until then.",
                      {
                        plan: t(
                          `voice.plans.${tenant.scheduled_downgrade.plan}`,
                          tenant.scheduled_downgrade.plan,
                        ),
                        date: formatDateTime(
                          tenant.scheduled_downgrade.effective_at,
                          i18n.language,
                        ),
                      },
                    )}
              </p>
            </div>
          </div>

          {canManage && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={cancelDowngrade.isPending}
              onClick={async () => {
                try {
                  await cancelDowngrade.mutateAsync();
                  toast.success(
                    t("voice.usage.downgradeCancelled", "Scheduled downgrade has been cancelled."),
                  );
                  refetch();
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
      )}

      {/* Top Cards: Plan Card & Minutes Gauge */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Current Plan Card */}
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
              onClick={() => setUpgradeOpen(true)}
              className="w-full h-9 text-xs gap-1.5"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>{t("voice.market.upgradePlan", "Change Plan")}</span>
            </Button>
          )}
        </div>

        {/* Minutes Gauge */}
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
      <div className="p-6 rounded-2xl border border-border bg-card space-y-5 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            <h3 className="font-bold text-base text-foreground">
              {t("voice.usage.daily", "Daily Minutes & Calls")}
            </h3>
          </div>
          <span className="text-xs text-muted-foreground">
            {t("voice.usage.daysRecorded", {
              count: chartData.length,
              defaultValue: `${chartData.length} days recorded`,
            })}
          </span>
        </div>

        {chartData.length === 0 ? (
          <div className="py-16 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
            {t("voice.usage.noData", "No daily consumption data recorded for this period.")}
          </div>
        ) : (
          <div className="h-72 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11 }}
                  stroke="currentColor"
                  className="text-muted-foreground"
                  reversed={isArabic}
                />
                <YAxis
                  tick={{ fontSize: 11 }}
                  stroke="currentColor"
                  className="text-muted-foreground"
                  orientation={isArabic ? "right" : "left"}
                />
                <Tooltip
                  cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    color: "var(--card-foreground)",
                    borderRadius: "12px",
                    fontSize: "12px",
                    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
                  }}
                  itemStyle={{
                    color: "var(--card-foreground)",
                  }}
                  labelStyle={{
                    color: "var(--muted-foreground)",
                    fontWeight: 600,
                  }}
                />
                <Bar
                  dataKey="minutes"
                  name={t("voice.usage.minutes", "Minutes")}
                  fill="var(--chart-1)"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="calls"
                  name={t("voice.usage.calls", "Calls")}
                  fill="var(--chart-2)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Outcome Distribution & Intent Breakdown Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Calls by Outcome */}
        <div className="p-6 rounded-2xl border border-border bg-card space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PieChartIcon className="w-4 h-4 text-primary" />
              <h3 className="font-bold text-sm text-foreground">
                {t("voice.usage.byOutcome", "Calls by Outcome")}
              </h3>
            </div>
            <span className="text-xs text-muted-foreground">
              {totalCallsInPeriod} {t("voice.calls.title", "Calls")}
            </span>
          </div>

          <div className="space-y-3 pt-2">
            {outcomeEntries.length === 0 ? (
              <p className="text-xs text-muted-foreground py-8 text-center">
                {t("voice.calls.noCalls", "No calls recorded")}
              </p>
            ) : (
              outcomeEntries.map(([outcome, count]) => {
                const pct =
                  totalCallsInPeriod > 0 ? Math.round((count / totalCallsInPeriod) * 100) : 0;

                return (
                  <div key={outcome} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <OutcomeChip outcome={outcome} />
                      <span className="font-mono text-muted-foreground">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-muted/60 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all duration-300 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Calls by Intent */}
        <div className="p-6 rounded-2xl border border-border bg-card space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              <h3 className="font-bold text-sm text-foreground">
                {t("voice.usage.byIntent", "Calls by Intent")}
              </h3>
            </div>
            <span className="text-xs text-muted-foreground">
              {usage?.by_intent?.length || 0} {t("voice.usage.intents", "Intents")}
            </span>
          </div>

          <div className="space-y-3 pt-2">
            {!usage?.by_intent || usage.by_intent.length === 0 ? (
              <p className="text-xs text-muted-foreground py-8 text-center">
                {t("voice.calls.noCalls", "No calls recorded")}
              </p>
            ) : (
              usage.by_intent.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2.5 rounded-xl border border-border/60 bg-muted/20 text-xs"
                >
                  <span className="font-medium font-mono text-foreground" dir="auto">
                    {item.intent}
                  </span>
                  <Badge variant="outline" className="font-mono text-xs">
                    {item.count} {t("voice.calls.title", "calls")}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Tenant Voice Settings (Managers only) */}
      {canManage && (
        <form
          onSubmit={handleSaveSettings}
          className="p-6 rounded-2xl border border-border bg-card space-y-6 shadow-xs"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-border">
            <div>
              <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                <Settings className="w-4 h-4 text-primary" />
                <span>{t("voice.usage.settings", "Voice Settings")}</span>
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {t(
                  "voice.settings.description",
                  "Configure tenant-wide voice agent defaults, timezone, overage, and retention policy.",
                )}
              </p>
            </div>

            <Button
              type="submit"
              size="sm"
              disabled={updateTenant.isPending}
              className="h-9 text-xs gap-1.5 w-full sm:w-auto shrink-0"
            >
              {updateTenant.isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>{t("common.save", "Save Settings")}</span>
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Default Language */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold">
                {t("voice.settings.defaultLanguage", "Default Language")}
              </Label>
              <Select
                value={settingsForm.language_default}
                onValueChange={(val) =>
                  setSettingsForm((prev) => ({
                    ...prev,
                    language_default: val as VoiceLanguage,
                  }))
                }
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ar">العربية (Arabic)</SelectItem>
                  <SelectItem value="en">English</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Timezone */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold">
                {t("voice.settings.timezone", "Timezone")}
              </Label>
              <Select
                value={settingsForm.timezone}
                onValueChange={(val) => setSettingsForm((prev) => ({ ...prev, timezone: val }))}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONES.map((tz) => (
                    <SelectItem key={tz.value} value={tz.value}>
                      {tz.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Data Retention Days */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold">
                {t("voice.settings.retentionDays", "Call Data Retention (Days)")}
              </Label>
              <Input
                type="number"
                min={7}
                max={365}
                value={settingsForm.retention_days ?? 30}
                onChange={(e) =>
                  setSettingsForm((prev) => ({
                    ...prev,
                    retention_days: parseInt(e.target.value, 10) || 30,
                  }))
                }
                onBlur={() =>
                  setSettingsForm((prev) => ({
                    ...prev,
                    retention_days: Math.min(365, Math.max(7, prev.retention_days ?? 30)),
                  }))
                }
                className="h-9 text-xs"
              />
              <p className="text-[11px] text-muted-foreground">
                {t(
                  "voice.settings.retentionHint",
                  "Call recordings and transcripts are permanently deleted after this duration.",
                )}
              </p>
            </div>

            {/* Overage Allowed Display (Managed by Plan) */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold">
                {t("voice.settings.overage", "Overage Billing")}
              </Label>
              <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-background/50">
                <div className="space-y-1 pe-4">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-medium text-foreground">
                      {t("voice.settings.allowOverage", "Allow Overage Usage")}
                    </p>
                    <Badge
                      variant={tenant?.overage_allowed ? "default" : "secondary"}
                      className="text-[10px] h-5"
                    >
                      {tenant?.overage_allowed
                        ? t("voice.settings.enabledInPlan", "Enabled in your plan")
                        : t("voice.settings.managedByPlan", "Set by Plan")}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {tenant?.overage_allowed
                      ? t(
                          "voice.settings.overageHint",
                          "Continue serving customer calls at SAR 0.50 / min after quota is exhausted.",
                        )
                      : t(
                          "voice.settings.overagePlanHint",
                          "Overage billing is managed according to your subscription tier.",
                        )}
                  </p>
                </div>
                <Switch
                  checked={!!tenant?.overage_allowed}
                  disabled={true}
                  className="opacity-70 cursor-not-allowed"
                />
              </div>
            </div>
          </div>
        </form>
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
