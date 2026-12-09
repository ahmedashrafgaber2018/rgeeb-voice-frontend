"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import {
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@ahmedashrafgaber2018/ui";
import { VoicePicker } from "@/components/voice/VoicePicker";
import type { VoiceCatalogVoice, VoiceDialect, VoiceLanguage } from "@/types/voice";

const DIALECT_OPTIONS: Array<{ value: VoiceDialect; labelKey: string; fallback: string }> = [
  { value: "hijazi", labelKey: "voice.agents.dialects.hijazi", fallback: "Hijazi" },
  { value: "najdi", labelKey: "voice.agents.dialects.najdi", fallback: "Najdi" },
  { value: "gulf", labelKey: "voice.agents.dialects.gulf", fallback: "Gulf" },
  { value: "msa", labelKey: "voice.agents.dialects.msa", fallback: "Modern Standard Arabic" },
];

export interface AgentBasicInfoSectionProps {
  name: string;
  onNameChange: (value: string) => void;
  language: VoiceLanguage;
  onLanguageChange: (value: VoiceLanguage) => void;
  dialect: VoiceDialect | null;
  onDialectChange: (value: VoiceDialect | null) => void;
  voiceId: string;
  onVoiceIdChange: (value: string) => void;
  voiceIdEn: string | null;
  onVoiceIdEnChange: (value: string | null) => void;
  greeting: string;
  onGreetingChange: (value: string) => void;
  voices: VoiceCatalogVoice[];
  disabled: boolean;
}

export function AgentBasicInfoSection({
  name,
  onNameChange,
  language,
  onLanguageChange,
  dialect,
  onDialectChange,
  voiceId,
  onVoiceIdChange,
  voiceIdEn,
  onVoiceIdEnChange,
  greeting,
  onGreetingChange,
  voices,
  disabled,
}: AgentBasicInfoSectionProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-4 p-4 sm:p-6 rounded-xl border border-border dark:border-border/70 bg-card">
      <h3 className="font-semibold text-base text-foreground">
        {t("voice.agents.basicInfo", "Basic Information")}
      </h3>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="agent-name">
            {t("common.name", "Agent Name")} <span className="text-destructive">*</span>
          </Label>
          <Input
            id="agent-name"
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder={t("voice.agents.namePlaceholder", "e.g. Sara - Receptionist")}
            disabled={disabled}
            maxLength={60}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="agent-language">{t("voice.agents.language", "Language")}</Label>
          <Select
            value={language}
            onValueChange={(val) => {
              const newLang = val as VoiceLanguage;
              onLanguageChange(newLang);
              if (newLang === "en") onDialectChange(null);
              else if (!dialect) onDialectChange("hijazi");
            }}
            disabled={disabled}
          >
            <SelectTrigger id="agent-language">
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
      </div>

      {language !== "en" && (
        <div className="space-y-1.5">
          <Label htmlFor="agent-dialect">{t("voice.agents.dialect", "Dialect")}</Label>
          <Select
            value={dialect || "hijazi"}
            onValueChange={(val) => onDialectChange(val as VoiceDialect)}
            disabled={disabled}
          >
            <SelectTrigger id="agent-dialect">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DIALECT_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {t(opt.labelKey, opt.fallback)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="space-y-2">
        <Label>{t("voice.agents.voice", "Voice Model")}</Label>
        <VoicePicker
          voices={voices}
          value={voiceId}
          onChange={onVoiceIdChange}
          language={language}
          dialect={dialect}
          disabled={disabled}
        />
      </div>

      {(language === "auto" || language === "en") && (
        <div className="space-y-2">
          <Label>{t("voice.agents.voiceEn", "English Voice Model (For English Calls)")}</Label>
          <VoicePicker
            voices={voices.filter((v) => v.language === "en" || !v.dialect)}
            value={voiceIdEn || ""}
            onChange={(val) => onVoiceIdEnChange(val || null)}
            language="en"
            dialect={null}
            disabled={disabled}
          />
        </div>
      )}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="agent-greeting">{t("voice.agents.greeting", "Greeting Phrase")}</Label>
          <span className="text-xs text-muted-foreground">{greeting.length}/300</span>
        </div>
        <Textarea
          id="agent-greeting"
          value={greeting}
          onChange={(e) => onGreetingChange(e.target.value)}
          placeholder={t(
            "voice.agents.greetingPlaceholder",
            "Initial words spoken when call connects...",
          )}
          rows={2}
          maxLength={300}
          disabled={disabled}
        />
      </div>
    </div>
  );
}
