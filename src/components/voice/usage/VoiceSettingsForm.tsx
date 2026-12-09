"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Loader2, Save, Settings } from "lucide-react";
import { toast } from "sonner";
import {
  Badge,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from "@ahmedashrafgaber2018/ui";
import { voiceErrorMessage } from "@/services/voiceService";
import type { VoiceLanguage, VoiceTenant, VoiceTenantUpdate } from "@/types/voice";

const TIMEZONES = [
  { value: "Asia/Riyadh", label: "Asia/Riyadh (GMT+3)" },
  { value: "Asia/Dubai", label: "Asia/Dubai (GMT+4)" },
  { value: "Africa/Cairo", label: "Africa/Cairo (GMT+3)" },
  { value: "UTC", label: "UTC (GMT+0)" },
  { value: "Europe/London", label: "Europe/London (GMT+1)" },
  { value: "America/New_York", label: "America/New_York (EST)" },
];

export interface VoiceSettingsFormProps {
  tenant?: VoiceTenant;
  isSaving: boolean;
  onSave: (payload: VoiceTenantUpdate) => Promise<unknown>;
}

export function VoiceSettingsForm({ tenant, isSaving, onSave }: VoiceSettingsFormProps) {
  const { t } = useTranslation();

  const [settingsForm, setSettingsForm] = React.useState<VoiceTenantUpdate>({
    language_default: tenant?.language_default ?? "ar",
    timezone: tenant?.timezone ?? "Asia/Riyadh",
    retention_days: tenant?.retention_days ?? 30,
    overage_allowed: tenant?.overage_allowed ?? true,
  });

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Send only fields that actually changed (per backend contract: language_default, timezone, retention_days)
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
      await onSave(payload);
      toast.success(t("voice.settings.saved", "Tenant settings saved successfully!"));
    } catch (err: unknown) {
      toast.error(voiceErrorMessage(err, (k, d) => t(k, d)));
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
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
          disabled={isSaving}
          className="h-9 text-xs gap-1.5 w-full sm:w-auto shrink-0"
        >
          {isSaving ? (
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
  );
}
