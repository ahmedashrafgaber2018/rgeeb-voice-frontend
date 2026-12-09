"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys, CACHE_TIMES } from "@/lib/queryKeys";
import { fetchVoiceCalls } from "@/services/voiceService";
import { useVoiceEntitlement } from "@/hooks/useVoiceEntitlement";

export interface UseVoiceInboxCountOptions {
  enabled?: boolean;
}

export function useVoiceInboxCount(options?: UseVoiceInboxCountOptions) {
  const isEnabled = options?.enabled ?? true;
  const { canRead } = useVoiceEntitlement({ enabled: isEnabled, includeTenant: false });

  const { data } = useQuery({
    queryKey: queryKeys.voice.calls({ needs_followup: true, per_page: 1 }),
    queryFn: () => fetchVoiceCalls({ needs_followup: true, per_page: 1 }),
    enabled: isEnabled && Boolean(canRead),
    staleTime: CACHE_TIMES.STANDARD,
    refetchInterval: isEnabled && Boolean(canRead) ? 300_000 : false,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: false,
  });

  return data?.total ?? 0;
}
