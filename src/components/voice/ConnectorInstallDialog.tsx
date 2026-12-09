"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Plug, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ahmedashrafgaber2018/ui";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Input } from "@ahmedashrafgaber2018/ui";
import { Label } from "@ahmedashrafgaber2018/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ahmedashrafgaber2018/ui";
import type { VoiceConnector, VoiceTool } from "@/types/voice";
import { ApiError } from "@/lib/api";
import { voiceErrorMessage } from "@/services/voiceService";
import { FOODICS_CONNECT_ROUTE, ODOO_CONNECT_ROUTE } from "@/lib/voice/connectorReasons";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

export interface ConnectorInstallDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  connector: VoiceConnector | null;
  /** POST /customer/voice/connectors/{key}/install with body exactly `{ fields }`. */
  onInstall: (fields: Record<string, string>) => Promise<VoiceTool>;
}

/** E.164: `+` then 8–15 digits (VOICE_PHASE2_MOBILE_HANDOFF §7/§10). */
export const E164_RE = /^\+[1-9]\d{7,14}$/;

/** Field names the backend treats as phone numbers (validated client-side as E.164). */
const PHONE_FIELDS = new Set(["business_number", "phone", "phone_number", "to_e164"]);

/** Only the connector's declared fields are sent; anything else is dropped (backend answers 400). */
export function buildInstallFields(
  connector: Pick<VoiceConnector, "fields">,
  values: Record<string, string>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of connector.fields) {
    const v = (values[f.name] ?? "").trim();
    if (v !== "") out[f.name] = v;
  }
  return out;
}

type InstallErrorKind = "foodics" | "odoo" | "unavailable" | "unknown_key" | "other";

function classifyInstallError(err: unknown): InstallErrorKind {
  if (err instanceof ApiError) {
    const body = err.body as { message?: unknown } | undefined;
    const msg = String(body?.message ?? err.message ?? "").toLowerCase();
    if (err.status === 404) return "unknown_key";
    if (msg.includes("voice_connector_unavailable")) return "unavailable";
    if (msg.includes("foodics")) return "foodics";
    if (msg.includes("odoo")) return "odoo";
  }
  return "other";
}

export function ConnectorInstallDialog({
  open,
  onOpenChange,
  connector,
  onInstall,
}: ConnectorInstallDialogProps) {
  const { t } = useTranslation();
  const router = useRouter();

  const [fieldValues, setFieldValues] = React.useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (connector) {
      const initial: Record<string, string> = {};
      connector.fields.forEach((f) => {
        initial[f.name] = "";
      });
      setFieldValues(initial);
    }
  }, [connector]);

  if (!connector) return null;

  const handleFieldChange = (name: string, value: string) => {
    setFieldValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleConfirm = async () => {
    for (const f of connector.fields) {
      const value = (fieldValues[f.name] ?? "").trim();
      if (f.required && !value) {
        toast.error(
          t("voice.connectors.fieldRequired", {
            field: f.label,
            defaultValue: `${f.label} is required`,
          }),
        );
        return;
      }
      if (value && PHONE_FIELDS.has(f.name) && !E164_RE.test(value)) {
        toast.error(
          t("voice.connectors.phoneInvalid", {
            field: f.label,
            defaultValue: `${f.label} must be an E.164 number like +9665XXXXXXXX`,
          }),
        );
        return;
      }
    }

    try {
      setIsSubmitting(true);
      const tool = await onInstall(buildInstallFields(connector, fieldValues));
      toast.success(
        t(
          "voice.connectors.installedAttach",
          "Connector installed. Attach the new tool to your agents so they can use it.",
        ),
      );
      setFieldValues({});
      onOpenChange(false);
      if (tool?.tool_id) {
        router.push(`/dashboard/tools/${tool.tool_id}`);
      }
    } catch (err: unknown) {
      const kind = classifyInstallError(err);
      if (kind === "foodics") {
        toast.error(
          t(
            "voice.connectors.errors.foodicsNotConnected",
            "Connect your Foodics account before installing this connector.",
          ),
          {
            action: {
              label: t("voice.connectors.reasons.connectFoodics", "Connect Foodics"),
              onClick: () => router.push(FOODICS_CONNECT_ROUTE),
            },
          },
        );
      } else if (kind === "odoo") {
        toast.error(
          t(
            "voice.connectors.errors.odooNotLinked",
            "Link your Odoo account before installing this connector.",
          ),
          {
            action: {
              label: t("voice.connectors.reasons.linkOdoo", "Link Odoo"),
              onClick: () => router.push(ODOO_CONNECT_ROUTE),
            },
          },
        );
      } else if (kind === "unavailable") {
        toast.error(
          t(
            "voice.connectors.errors.unavailable",
            "This connector is not available for your account yet.",
          ),
        );
      } else if (kind === "unknown_key") {
        toast.error(
          t(
            "voice.connectors.errors.unknownKey",
            "This connector no longer exists. Refresh the gallery and try again.",
          ),
        );
      } else {
        toast.error(voiceErrorMessage(err, (k, d) => t(k, d)));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto sm:rounded-2xl dark:border-border/70 dark:bg-card">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plug className="w-5 h-5 text-primary" />
            <span>
              {t("voice.connectors.installTitle", {
                name: connector.name,
                defaultValue: `Install ${connector.name}`,
              })}
            </span>
          </DialogTitle>
          <DialogDescription>{connector.description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {connector.fields.length === 0 && (
            <p className="text-xs text-muted-foreground">
              {t(
                "voice.connectors.noFieldsHint",
                "Nothing to configure — this connector uses the account you already connected.",
              )}
            </p>
          )}

          {connector.fields.map((f) => {
            const isPhone = PHONE_FIELDS.has(f.name);
            return (
              <div key={f.name} className="space-y-1.5">
                <Label
                  htmlFor={`field-${f.name}`}
                  className="text-xs font-semibold flex items-center justify-between"
                >
                  <span>{f.label}</span>
                  {f.required && (
                    <span className="text-destructive text-[10px]">
                      * {t("common.required", "Required")}
                    </span>
                  )}
                </Label>

                {f.type === "secret" ? (
                  <Input
                    type="password"
                    id={`field-${f.name}`}
                    autoComplete="off"
                    value={fieldValues[f.name] || ""}
                    onChange={(e) => handleFieldChange(f.name, e.target.value)}
                    placeholder={t("voice.connectors.secretPlaceholder", "Paste the value")}
                    className="h-9 text-xs font-mono"
                    dir="ltr"
                  />
                ) : f.type === "select" && f.options ? (
                  <Select
                    value={fieldValues[f.name] || ""}
                    onValueChange={(val) => handleFieldChange(f.name, val)}
                  >
                    <SelectTrigger id={`field-${f.name}`} className="h-9 text-xs">
                      <SelectValue placeholder={f.label} />
                    </SelectTrigger>
                    <SelectContent>
                      {f.options.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value} className="text-xs">
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    id={`field-${f.name}`}
                    type={isPhone ? "tel" : "text"}
                    autoComplete="off"
                    inputMode={isPhone ? "tel" : undefined}
                    value={fieldValues[f.name] || ""}
                    onChange={(e) => handleFieldChange(f.name, e.target.value)}
                    placeholder={isPhone ? "+9665XXXXXXXX" : f.label}
                    className={isPhone ? "h-9 text-xs font-mono" : "h-9 text-xs"}
                    dir={isPhone ? "ltr" : undefined}
                  />
                )}
                {isPhone && (
                  <p className="text-[10px] text-muted-foreground">
                    {t(
                      "voice.connectors.phoneHint",
                      "Your business number that receives the follow-up notice. It is stored as a secret and never shown again.",
                    )}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className="w-full sm:w-auto dark:border-border/70"
          >
            {t("common.cancel", "Cancel")}
          </Button>
          <Button
            size="sm"
            onClick={handleConfirm}
            disabled={isSubmitting}
            className="gap-1.5 w-full sm:w-auto"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{t("voice.connectors.installing", "Installing...")}</span>
              </>
            ) : (
              <span>{t("voice.connectors.confirmInstall", "Install & Configure")}</span>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
