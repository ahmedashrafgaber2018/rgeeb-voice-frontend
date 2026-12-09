import { useAuth } from "@/contexts/AuthContext";

/**
 * Voice Console permissions from POST /api/login & GET /api/profile:
 * - voice.read: GET routes
 * - voice.manage: mutations
 */
export function useVoicePermission(): { read: boolean; manage: boolean; canManage: boolean } {
  const { user, hasPermission } = useAuth();
  if (!user || user.type !== "customer") {
    return { read: false, manage: false, canManage: false };
  }
  const manage = hasPermission("voice.manage");
  const read = manage || hasPermission("voice.read");
  return { read, manage, canManage: manage };
}
