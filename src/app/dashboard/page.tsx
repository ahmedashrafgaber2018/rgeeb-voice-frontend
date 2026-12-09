"use client";

import { EmptyState, PageHeader, StatCard } from "@ahmedashrafgaber2018/ui";
import { Bot, Clock, Gauge, PhoneCall } from "lucide-react";
import { useTranslation } from "react-i18next";
import { env } from "@/lib/env";

export default function VoiceOverviewPage() {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("overview.title")}
        description={t("overview.subtitle", { api: env.apiUrl })}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t("overview.callsToday")} value="—" icon={<PhoneCall />} />
        <StatCard label={t("overview.activeAgents")} value="—" icon={<Bot />} />
        <StatCard label={t("overview.avgHandleTime")} value="—" icon={<Clock />} />
        <StatCard label={t("overview.minutesUsed")} value="—" icon={<Gauge />} />
      </div>

      <div className="bg-card rounded-xl border">
        <EmptyState title={t("overview.emptyTitle")} description={t("overview.emptyDesc")} />
      </div>
    </div>
  );
}
