"use client";

import * as React from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { AlertTriangle, AlertCircle, CreditCard, ExternalLink, CalendarClock } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { openPaymentLink } from "@/views/subscription/helpers";
import {
  checkoutVoicePlan,
  cancelVoiceDowngrade,
  isScheduledDowngradeDue,
  voiceErrorMessage,
} from "@/services/voiceService";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queryKeys";
import { formatDateTime } from "@/lib/voice/format";
import { cn } from "@ahmedashrafgaber2018/ui";
import type { VoiceTenant } from "@/types/voice";
import { toast } from "sonner";

import { UpgradeDialog } from "@/components/voice/UpgradeDialog";
import { Sparkles } from "lucide-react";

export interface VoiceStatusBannerProps {
  tenant: VoiceTenant;
  canManage?: boolean;
}

type BannerTone = "brand" | "warning" | "danger" | "info";

/** Rgeeb design-token classes per banner tone (container, icon, outline CTA). */
const BANNER_TONE: Record<BannerTone, { box: string; icon: string; cta: string }> = {
  brand: {
    box: "border-primary/30 bg-primary/10 text-foreground",
    icon: "text-primary",
    cta: "",
  },
  warning: {
    box: "border-status-warning/30 bg-status-warning/10 text-foreground",
    icon: "text-status-warning",
    cta: "border-status-warning/40 text-status-warning hover:bg-status-warning/15 hover:text-status-warning",
  },
  danger: {
    box: "border-destructive/30 bg-destructive/10 text-foreground",
    icon: "text-destructive",
    cta: "border-destructive/40 text-destructive hover:bg-destructive/15 hover:text-destructive",
  },
  info: {
    box: "border-status-info/30 bg-status-info/10 text-foreground",
    icon: "text-status-info",
    cta: "border-status-info/40 text-status-info hover:bg-status-info/15 hover:text-status-info",
  },
};

const BOX_BASE =
  "flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-xl border shadow-xs";
const CTA_BASE = "shrink-0 w-full sm:w-auto bg-transparent";

export function VoiceStatusBanner({ tenant, canManage = false }: VoiceStatusBannerProps) {
  const { t, i18n } = useTranslation();
  const qc = useQueryClient();
  const [isPaying, setIsPaying] = React.useState(false);
  const [isCancelling, setIsCancelling] = React.useState(false);
  const [upgradeOpen, setUpgradeOpen] = React.useState(false);

  const scheduled = tenant.scheduled_downgrade ?? null;
  const downgradeDue = isScheduledDowngradeDue(tenant);
  const planLabel = (plan: string) => t(`voice.plans.${plan}`, plan);

  // §8: once the boundary passed, only a payment for the scheduled plan reactivates calls.
  const handleRenewScheduled = async () => {
    if (!canManage || !scheduled || scheduled.plan === "trial") return;
    try {
      setIsPaying(true);
      const res = await checkoutVoicePlan({ plan: scheduled.plan });
      if (res.payment_url) {
        openPaymentLink(res.payment_url, t);
      } else {
        toast.success(res.message || t("voice.banner.renewApplied", "Your plan has been renewed."));
        qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
      }
    } catch (err: unknown) {
      toast.error(voiceErrorMessage(err, (k, d) => t(k, d)));
    } finally {
      setIsPaying(false);
    }
  };

  const handleCancelScheduled = async () => {
    if (!canManage) return;
    try {
      setIsCancelling(true);
      await cancelVoiceDowngrade();
      toast.success(t("voice.usage.downgradeCancelled", "Scheduled downgrade has been cancelled."));
      qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
    } catch (err: unknown) {
      toast.error(voiceErrorMessage(err, (k, d) => t(k, d)));
    } finally {
      setIsCancelling(false);
    }
  };

  // An overdue renewal is a checkout (`POST /checkout` = first payment or due renewal);
  // `POST /upgrade` only moves an active paid tenant to a higher plan and refuses the same plan.
  const handlePayNow = async () => {
    if (!canManage) return;
    try {
      setIsPaying(true);
      const res = await checkoutVoicePlan({
        plan: tenant.plan === "trial" ? "starter" : tenant.plan,
      });
      if (res.payment_url) {
        openPaymentLink(res.payment_url, t);
      }
    } catch (err: unknown) {
      toast.error(voiceErrorMessage(err, (k, d) => t(k, d)));
    } finally {
      setIsPaying(false);
    }
  };

  const shell = (
    tone: BannerTone,
    Icon: React.ElementType,
    message: React.ReactNode,
    action: React.ReactNode,
    role: "alert" | "status" | undefined = tone === "danger" || tone === "warning"
      ? "alert"
      : "status",
  ) => (
    <div role={role} className={cn(BOX_BASE, BANNER_TONE[tone].box)}>
      <div className="flex items-center gap-3">
        <Icon className={cn("w-5 h-5 shrink-0", BANNER_TONE[tone].icon)} aria-hidden="true" />
        <p className="text-sm font-medium">{message}</p>
      </div>
      {action}
    </div>
  );

  const ctaClass = (tone: BannerTone) => cn(CTA_BASE, BANNER_TONE[tone].cta);

  // 0. Trial Plan Active
  if (tenant.plan === "trial" && tenant.status !== "suspended") {
    const periodEnd = new Date(tenant.period_end);
    const now = new Date();
    const daysLeft = Math.max(
      0,
      Math.ceil((periodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
    );
    const minutesLeft = Math.max(0, (tenant.minutes_included || 0) - (tenant.minutes_used || 0));

    return (
      <>
        {shell(
          "brand",
          Sparkles,
          t("voice.banner.trialInfo", {
            minutes: minutesLeft,
            days: daysLeft,
            defaultValue: `Trial: ${minutesLeft} minutes and ${daysLeft} days left.`,
          }),
          canManage && (
            <Button
              size="sm"
              variant="default"
              className="shrink-0 shadow-sm w-full sm:w-auto"
              onClick={() => setUpgradeOpen(true)}
            >
              <CreditCard className="w-4 h-4 me-1.5" />
              {t("voice.banner.choosePlan", "Choose a plan")}
            </Button>
          ),
        )}
        <UpgradeDialog open={upgradeOpen} onOpenChange={setUpgradeOpen} currentPlan="trial" />
      </>
    );
  }

  // 1. Past Due
  if (tenant.status === "past_due") {
    const suspendAt = (tenant as any).suspend_at ? new Date((tenant as any).suspend_at) : null;
    const daysUntilSuspend = suspendAt
      ? Math.max(0, Math.ceil((suspendAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
      : null;

    return shell(
      "warning",
      AlertTriangle,
      daysUntilSuspend !== null
        ? t("voice.banner.pastDueWithDays", {
            days: daysUntilSuspend,
            defaultValue: `Payment is overdue. Service will be suspended in ${daysUntilSuspend} days.`,
          })
        : t(
            "voice.banner.pastDue",
            "Payment is overdue. The widget keeps working for a few days, then calls are refused.",
          ),
      canManage && (
        <Button
          size="sm"
          variant="outline"
          className={ctaClass("warning")}
          onClick={handlePayNow}
          disabled={isPaying}
        >
          <CreditCard className="w-4 h-4 me-1.5" />
          {t("voice.banner.pastDueCta", "Pay now")}
        </Button>
      ),
    );
  }

  // 2. Suspended
  if (tenant.status === "suspended") {
    return shell(
      "danger",
      AlertCircle,
      t("voice.banner.suspended", "Service suspended: calls are refused until payment."),
      canManage && (
        <Button
          size="sm"
          variant="outline"
          className={ctaClass("danger")}
          onClick={handlePayNow}
          disabled={isPaying}
        >
          <CreditCard className="w-4 h-4 me-1.5" />
          {t("voice.banner.suspendedCta", "Reactivate service")}
        </Button>
      ),
    );
  }

  // 3. Cancelled
  if (tenant.status === "cancelled") {
    return shell(
      "danger",
      AlertCircle,
      t(
        "voice.banner.cancelled",
        "Voice subscription cancelled. Reactivate from marketplace to resume service.",
      ),
      <Button asChild size="sm" variant="outline" className={ctaClass("danger")}>
        <Link href="/dashboard/marketplace?highlight=voice_agent">
          <ExternalLink className="w-4 h-4 me-1.5" />
          {t("voice.banner.cancelledCta", "View in Marketplace")}
        </Link>
      </Button>,
    );
  }

  // 3b. Scheduled lower plan is due: calls are refused as past_due although status reads active
  if (scheduled && downgradeDue && tenant.status === "active") {
    return shell(
      "warning",
      AlertTriangle,
      t("voice.banner.downgradeDue", {
        plan: planLabel(scheduled.plan),
        defaultValue: `Your plan change is due — renew on the ${planLabel(scheduled.plan)} plan to continue. Calls are refused until it is paid.`,
      }),
      canManage && (
        <Button
          size="sm"
          variant="outline"
          className={ctaClass("warning")}
          onClick={handleRenewScheduled}
          disabled={isPaying}
        >
          <CreditCard className="w-4 h-4 me-1.5" />
          {t("voice.banner.downgradeDueCta", "Renew to continue")}
        </Button>
      ),
    );
  }

  // 4. Quota Exhausted
  if (tenant.status === "active" && tenant.minutes_left <= 0 && !tenant.overage_allowed) {
    return shell(
      "danger",
      AlertCircle,
      t(
        "voice.banner.noMinutes",
        "Quota exhausted — callers hear the quota message. Upgrade your plan or enable overage.",
      ),
      <Button asChild size="sm" variant="outline" className={ctaClass("danger")}>
        <Link href="/dashboard/usage">{t("voice.banner.manageMinutes", "Manage Usage")}</Link>
      </Button>,
    );
  }

  // 5. Low Minutes Warning
  if (
    tenant.status === "active" &&
    tenant.minutes_left > 0 &&
    tenant.minutes_left <= 0.1 * tenant.minutes_included
  ) {
    return shell(
      "warning",
      AlertTriangle,
      t("voice.banner.lowMinutes", {
        left: tenant.minutes_left,
        defaultValue: `${tenant.minutes_left} minutes left this period.`,
      }),
      <Button asChild size="sm" variant="outline" className={ctaClass("warning")}>
        <Link href="/dashboard/usage">{t("voice.banner.manageMinutes", "Manage Usage")}</Link>
      </Button>,
    );
  }

  // 6. Scheduled lower plan, not due yet (info)
  if (scheduled && !downgradeDue && tenant.status === "active") {
    return shell(
      "info",
      CalendarClock,
      t("voice.banner.downgradeScheduledInfo", {
        plan: planLabel(scheduled.plan),
        date: formatDateTime(scheduled.effective_at, i18n.language),
        defaultValue: `Moving to the ${planLabel(scheduled.plan)} plan on ${formatDateTime(scheduled.effective_at, i18n.language)}.`,
      }),
      canManage && (
        <Button
          size="sm"
          variant="outline"
          className={ctaClass("info")}
          onClick={handleCancelScheduled}
          disabled={isCancelling}
        >
          {t("voice.usage.cancelDowngrade", "Cancel Downgrade")}
        </Button>
      ),
      "status",
    );
  }

  return null;
}
