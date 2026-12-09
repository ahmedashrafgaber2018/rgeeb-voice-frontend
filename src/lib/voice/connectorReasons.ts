/**
 * Maps the backend `unavailable_reason` code of a Voice connector (VOICE_PHASE2_MOBILE_HANDOFF
 * §10) to copy and, where the customer can fix it, an action link. Unknown codes fall back to a
 * generic "Unavailable" with the raw code kept for a tooltip only.
 */
export type ConnectorReasonKind =
  | "connect_foodics"
  | "link_odoo"
  | "whatsapp_disabled"
  | "oauth_pending"
  | "cameras_required"
  | "unknown";

export interface ConnectorReasonInfo {
  kind: ConnectorReasonKind;
  /** i18n key under `voice.connectors.reasons.*`. */
  messageKey: string;
  messageFallback: string;
  /** Dashboard route the user can take to fix the reason, when there is one. */
  actionHref?: string;
  actionKey?: string;
  actionFallback?: string;
}

export const FOODICS_CONNECT_ROUTE = "/dashboard/foodics/connection";
export const ODOO_CONNECT_ROUTE = "/dashboard/odoo";

export function describeConnectorReason(reason: string | null | undefined): ConnectorReasonInfo {
  const code = (reason ?? "").trim().toLowerCase();

  if (code === "foodics_not_connected") {
    return {
      kind: "connect_foodics",
      messageKey: "voice.connectors.reasons.foodics_not_connected",
      messageFallback: "Foodics is not connected to your account yet.",
      actionHref: FOODICS_CONNECT_ROUTE,
      actionKey: "voice.connectors.reasons.connectFoodics",
      actionFallback: "Connect Foodics",
    };
  }
  if (code === "odoo_not_connected") {
    return {
      kind: "link_odoo",
      messageKey: "voice.connectors.reasons.odoo_not_connected",
      messageFallback: "Odoo is not linked to your account yet.",
      actionHref: ODOO_CONNECT_ROUTE,
      actionKey: "voice.connectors.reasons.linkOdoo",
      actionFallback: "Link Odoo",
    };
  }
  if (code === "whatsapp_not_enabled" || code === "whatsapp_not_configured") {
    return {
      kind: "whatsapp_disabled",
      messageKey: "voice.connectors.reasons.whatsapp_not_enabled",
      messageFallback: "Coming soon — WhatsApp is not enabled on the platform yet.",
    };
  }
  if (
    code === "zoho_not_connected" ||
    code === "hubspot_not_connected" ||
    code === "calendly_not_connected" ||
    code === "google_not_connected" ||
    code.includes("oauth")
  ) {
    return {
      kind: "oauth_pending",
      messageKey: "voice.connectors.reasons.oauth_pending",
      messageFallback:
        "Coming soon — this integration is waiting for its sign-in (OAuth) approval.",
    };
  }
  if (code === "cameras_required" || code === "camera_required" || code === "no_cameras") {
    return {
      kind: "cameras_required",
      messageKey: "voice.connectors.reasons.cameras_required",
      messageFallback: "Needs cameras on the account.",
    };
  }
  return {
    kind: "unknown",
    messageKey: "voice.connectors.reasons.unknown",
    messageFallback: "This connector is not available for your account right now.",
  };
}
