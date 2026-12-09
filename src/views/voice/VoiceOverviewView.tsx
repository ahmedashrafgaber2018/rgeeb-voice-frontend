"use client";

import * as React from "react";
import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Code, Radio, ArrowUpRight, PhoneCall, AlertCircle } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { PageLoadingSkeleton } from "@/components/dashboard/loading-skeleton";
import TranslatedErrorFallback from "@/components/dashboard/TranslatedErrorFallback";
import { VoiceMinutesGauge } from "@/components/voice/VoiceMinutesGauge";
import { VoiceKpiRow } from "@/components/voice/VoiceKpiRow";
import { RecentCallsCard } from "@/components/voice/RecentCallsCard";
import { TopIntentsCard } from "@/components/voice/TopIntentsCard";
import { TestCallDialog } from "@/components/voice/TestCallDialog";
import { TrialCountdown } from "@/components/voice/TrialCountdown";
import {
  useVoiceTenant,
  useVoiceUsage,
  useVoiceCalls,
  useVoiceAgents,
} from "@/services/voice/queries";
import { useVoicePermission } from "@/hooks/useVoicePermission";
import { projectMinutes } from "@/lib/voice/gaugeMath";

export default function VoiceOverviewView() {
  const { t } = useTranslation();
  const { manage } = useVoicePermission();
  const [testDialogOpen, setTestDialogOpen] = useState(false);

  const {
    data: tenant,
    isLoading: isTenantLoading,
    error: tenantError,
    refetch: refetchTenant,
  } = useVoiceTenant();

  const {
    data: usage,
    isLoading: isUsageLoading,
    error: usageError,
  } = useVoiceUsage("current", {
    refetchInterval: 60_000,
  });

  const { data: callsData, isLoading: isCallsLoading } = useVoiceCalls({ per_page: 5 });

  // Real open follow-up count (same query/cache as the sub-nav badge and the Inbox page).
  // Previously this was derived from the 5 most recent calls only, so it under-counted.
  const { data: followupsData } = useVoiceCalls({ needs_followup: true, per_page: 100 });

  const { data: agentsData } = useVoiceAgents();

  if (isTenantLoading || isUsageLoading) {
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

  const calls = callsData?.items || [];
  const defaultAgent = agentsData?.agents?.find((a) => a.is_default) || agentsData?.agents?.[0];

  const needsFollowupCount = (followupsData?.items ?? []).filter((c) => !c.handled_at).length;

  const hasFirstCall = !!tenant.onboarding?.first_call_at || calls.length > 0;

  const projected = usage ? projectMinutes(usage) : undefined;

  return (
    <div className="space-y-6">
      {/* Top action bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {t("voice.overview.title", "Voice Agent Overview")}
            </h1>
            <TrialCountdown tenant={tenant} />
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            {t("voice.overview.subtitle", "Live call activity, AI performance, and minutes usage")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {!hasFirstCall && (
            <Button
              variant="outline"
              size="sm"
              asChild
              className="gap-1.5 text-xs w-full sm:w-auto border-border dark:border-border/70"
            >
              <Link href="/dashboard/install">
                <Code className="w-3.5 h-3.5" />
                <span>{t("voice.overview.installCta", "Install Widget")}</span>
              </Link>
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setTestDialogOpen(true)}
            className="gap-1.5 text-xs w-full sm:w-auto border-border dark:border-border/70"
          >
            <Radio className="w-3.5 h-3.5 text-primary" />
            <span>{t("voice.overview.testCall", "Test Call")}</span>
          </Button>

          {manage && (
            <Button size="sm" asChild className="gap-1.5 text-xs w-full sm:w-auto">
              <Link href="/dashboard/usage">
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>{t("voice.overview.upgrade", "Manage Plan")}</span>
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Minutes Quota Gauge */}
      <VoiceMinutesGauge
        minutesUsed={tenant.minutes_used}
        minutesIncluded={tenant.minutes_included}
        minutesLeft={tenant.minutes_left}
        overageMinutes={tenant.overage_minutes}
        overageAllowed={tenant.overage_allowed}
        projected={projected}
        periodEnd={tenant.period_end}
        size="lg"
      />

      {/* KPI Cards */}
      {usage ? (
        <VoiceKpiRow usage={usage} needsFollowupCount={needsFollowupCount} />
      ) : usageError ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-dashed border-border bg-muted/30 p-3 text-xs text-muted-foreground"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          {t(
            "voice.overview.usageUnavailable",
            "Call statistics are temporarily unavailable. Minutes and recent calls are still up to date.",
          )}
        </div>
      ) : null}

      {/* Empty State when no calls exist yet */}
      {!hasFirstCall && calls.length === 0 ? (
        <div className="p-8 sm:p-12 rounded-2xl border border-dashed border-border/80 dark:border-border/60 bg-card text-center space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center text-primary mx-auto">
            <PhoneCall className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="font-bold text-base text-foreground">
              {t("voice.overview.noCallsYet", "Ready to receive your first call")}
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {t(
                "voice.overview.noCallsHint",
                "Install the widget on your site to receive your first call, or trigger a test call above.",
              )}
            </p>
          </div>
          <Button asChild size="sm" className="gap-2">
            <Link href="/dashboard/install">
              <Code className="w-4 h-4" />
              <span>{t("voice.overview.installCta", "Install the widget")}</span>
            </Link>
          </Button>
        </div>
      ) : (
        /* Charts & Activity Grid */
        <div className="grid gap-6 lg:grid-cols-2">
          <RecentCallsCard calls={calls} isLoading={isCallsLoading} />
          <TopIntentsCard intents={usage?.by_intent || []} />
        </div>
      )}

      <TestCallDialog agent={defaultAgent} open={testDialogOpen} onOpenChange={setTestDialogOpen} />
    </div>
  );
}
