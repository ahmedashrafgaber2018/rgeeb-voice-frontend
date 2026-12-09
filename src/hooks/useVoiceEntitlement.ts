import { useVoicePermission } from "@/hooks/useVoicePermission";
import { useVoiceTenant } from "@/services/voice/queries";
import type { VoiceTenant, VoiceTenantStatus } from "@/types/voice";

export interface VoiceEntitlement {
  owned: boolean;
  read: boolean;
  canRead: boolean;
  isLoading: boolean;
  tenant?: VoiceTenant;
  status?: VoiceTenantStatus;
}

export interface UseVoiceEntitlementOptions {
  enabled?: boolean;
  includeTenant?: boolean;
}

/**
 * In the standalone Voice service, tenant ownership is determined directly by
 * GET /api/customer/voice/tenant (200 = active/past_due/suspended subscription, 400 = not set up).
 */
export function useVoiceEntitlement(options?: UseVoiceEntitlementOptions): VoiceEntitlement {
  const isEnabled = options?.enabled ?? true;
  const includeTenant = options?.includeTenant ?? true;
  const { read } = useVoicePermission();

  const { data: tenant, isLoading, isError } = useVoiceTenant({
    enabled: isEnabled && includeTenant && read,
  });

  const owned = Boolean(tenant) && !isError;

  return {
    owned,
    read,
    canRead: isEnabled && read && (!includeTenant || owned),
    isLoading: isEnabled && includeTenant && read ? isLoading : false,
    tenant,
    status: tenant?.status,
  };
}
