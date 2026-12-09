"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { AccessDenied } from "@ahmedashrafgaber2018/ui";
import { PageLoadingSkeleton } from "@/components/dashboard/loading-skeleton";
import { useVoiceEntitlement } from "@/hooks/useVoiceEntitlement";
import { useVoicePermission } from "@/hooks/useVoicePermission";
import { VoiceStatusBanner } from "@/components/voice/VoiceStatusBanner";
import { VoiceSubNav } from "@/components/voice/VoiceSubNav";

export function VoiceGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { read, manage } = useVoicePermission();
  const { owned, isLoading, tenant } = useVoiceEntitlement({ includeTenant: true });

  // 1. Permission Check
  if (!read) {
    return <AccessDenied />;
  }

  // 2. Loading State
  if (isLoading) {
    return <PageLoadingSkeleton />;
  }

  // 3. Entitlement Check
  if (!owned) {
    router.replace("/dashboard/marketplace?highlight=voice_agent");
    return null;
  }

  // 4. Onboarding Auto-Redirect (once per session unless skipped)
  const isOnboarding = pathname === "/dashboard/onboarding";
  if (
    tenant &&
    tenant.onboarding.first_call_at === null &&
    !tenant.onboarding.has_agent &&
    pathname === "/dashboard"
  ) {
    const skipped =
      typeof window !== "undefined" ? sessionStorage.getItem("voice.onboarding.skipped") : null;
    if (!skipped) {
      router.replace("/dashboard/onboarding");
      return null;
    }
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      {tenant && <VoiceStatusBanner tenant={tenant} canManage={manage} />}
      {!isOnboarding && <VoiceSubNav />}
      <div>{children}</div>
    </div>
  );
}
