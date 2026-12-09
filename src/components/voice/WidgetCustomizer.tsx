"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Palette, MessageSquare, Languages, Layout, UserCheck } from "lucide-react";
import { Input } from "@ahmedashrafgaber2018/ui";
import { Label } from "@ahmedashrafgaber2018/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ahmedashrafgaber2018/ui";
import type { VoiceAgent, VoiceLanguage, WidgetPosition } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface WidgetCustomizerValue {
  agentId?: string;
  lang: VoiceLanguage;
  theme: string;
  position: WidgetPosition;
  title: string;
  greeting: string;
}

export interface WidgetCustomizerProps {
  value: WidgetCustomizerValue;
  onChange: (next: WidgetCustomizerValue) => void;
  agents: VoiceAgent[];
  disabled?: boolean;
  className?: string;
}

const THEME_SWATCHES = [
  "#FE9920", // Brand amber
  "#10b981", // Emerald
  "#3b82f6", // Blue
  "#8b5cf6", // Purple
];

export function WidgetCustomizer({
  value,
  onChange,
  agents,
  disabled = false,
  className,
}: WidgetCustomizerProps) {
  const { t } = useTranslation();

  const update = <K extends keyof WidgetCustomizerValue>(
    field: K,
    val: WidgetCustomizerValue[K],
  ) => {
    onChange({
      ...value,
      [field]: val,
    });
  };

  return (
    <div
      className={cn(
        "p-4 sm:p-6 rounded-2xl border border-border bg-card space-y-5 shadow-xs",
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <Palette className="w-4 h-4 text-primary shrink-0" />
        <h3 className="font-bold text-base text-foreground">
          {t("voice.install.customize", "Customize Widget Appearance")}
        </h3>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
        {/* Agent select */}
        <div className="space-y-1.5">
          <Label htmlFor="customizer-agent">{t("voice.install.agent", "Connected Agent")}</Label>
          <Select
            value={value.agentId || "default"}
            onValueChange={(val) => update("agentId", val === "default" ? undefined : val)}
            disabled={disabled}
          >
            <SelectTrigger id="customizer-agent">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="default">{t("voice.agents.default", "Default Agent")}</SelectItem>
              {agents.map((ag) => (
                <SelectItem key={ag.agent_id} value={ag.agent_id}>
                  {ag.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Language select */}
        <div className="space-y-1.5">
          <Label htmlFor="customizer-lang">{t("voice.install.language", "Widget Language")}</Label>
          <Select
            value={value.lang}
            onValueChange={(val) => update("lang", val as VoiceLanguage)}
            disabled={disabled}
          >
            <SelectTrigger id="customizer-lang">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ar">
                {t("voice.agents.languages.ar", "Arabic (العربية)")}
              </SelectItem>
              <SelectItem value="en">{t("voice.agents.languages.en", "English")}</SelectItem>
              <SelectItem value="auto">
                {t("voice.agents.languages.auto", "Auto-detect (تلقائي)")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Position select */}
        <div className="space-y-1.5">
          <Label htmlFor="customizer-pos">{t("voice.install.position", "Screen Position")}</Label>
          <Select
            value={value.position}
            onValueChange={(val) => update("position", val as WidgetPosition)}
            disabled={disabled}
          >
            <SelectTrigger id="customizer-pos">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="bottom-right">
                {t("voice.install.positionBottomRight", "Bottom Right (الأسفل يميناً)")}
              </SelectItem>
              <SelectItem value="bottom-left">
                {t("voice.install.positionBottomLeft", "Bottom Left (الأسفل يساراً)")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Theme color */}
        <div className="space-y-1.5">
          <Label htmlFor="customizer-theme">{t("voice.install.theme", "Theme Color")}</Label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Input
                id="customizer-theme"
                value={value.theme}
                onChange={(e) => update("theme", e.target.value)}
                maxLength={7}
                placeholder="#FE9920"
                disabled={disabled}
                className="font-mono text-xs uppercase"
              />
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {THEME_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  disabled={disabled}
                  onClick={() => update("theme", swatch)}
                  className={cn(
                    "w-7 h-7 rounded-full border-2 transition-all p-0 cursor-pointer hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 shrink-0",
                    value.theme.toLowerCase() === swatch.toLowerCase()
                      ? "border-foreground scale-110 shadow-xs ring-2 ring-primary/20"
                      : "border-transparent opacity-80 hover:opacity-100",
                  )}
                  style={{ backgroundColor: swatch }}
                  aria-label={swatch}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <Label htmlFor="customizer-title">{t("voice.install.widgetTitle", "Widget Title")}</Label>
          <Input
            id="customizer-title"
            value={value.title}
            onChange={(e) => update("title", e.target.value)}
            placeholder="Rgeeb Voice"
            maxLength={60}
            disabled={disabled}
          />
        </div>

        {/* Greeting */}
        <div className="space-y-1.5">
          <Label htmlFor="customizer-greeting">
            {t("voice.install.greeting", "Greeting Bubble")}
          </Label>
          <Input
            id="customizer-greeting"
            value={value.greeting}
            onChange={(e) => update("greeting", e.target.value)}
            placeholder={t("voice.install.greetingPlaceholder", "Talk with our AI assistant")}
            maxLength={120}
            disabled={disabled}
          />
        </div>
      </div>
    </div>
  );
}
