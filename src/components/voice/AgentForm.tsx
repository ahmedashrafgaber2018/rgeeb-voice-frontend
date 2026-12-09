"use client";

import * as React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, Loader2 } from "lucide-react";
import { Button, Label, Switch, cn } from "@ahmedashrafgaber2018/ui";
import { INDUSTRY_TEMPLATES } from "@/lib/voice/instructionTemplates";
import type {
  VoiceAgent,
  VoiceAgentInput,
  VoiceAgentTemplate,
  VoiceCatalogVoice,
  VoiceDialect,
  VoiceDocument,
  VoiceLanguage,
  VoiceTenantLimits,
  VoiceTool,
} from "@/types/voice";
import { AgentBasicInfoSection } from "./agent-form/AgentBasicInfoSection";
import { AgentInstructionsSection } from "./agent-form/AgentInstructionsSection";
import { AgentResourcesSection } from "./agent-form/AgentResourcesSection";

export interface AgentFormProps {
  mode: "full" | "quick";
  initial?: VoiceAgent;
  voices: VoiceCatalogVoice[];
  documents: VoiceDocument[];
  tools: VoiceTool[];
  limits: VoiceTenantLimits;
  templates?: VoiceAgentTemplate[];
  onSubmit: (input: VoiceAgentInput) => void;
  isPending: boolean;
  canManage: boolean;
  className?: string;
}

export function AgentForm({
  mode,
  initial,
  voices,
  documents,
  tools,
  limits,
  templates = [],
  onSubmit,
  isPending,
  canManage,
  className,
}: AgentFormProps) {
  const { t } = useTranslation();
  const defaultTemplate = INDUSTRY_TEMPLATES.restaurant;

  const [name, setName] = useState(initial?.name || "");
  const [language, setLanguage] = useState<VoiceLanguage>(initial?.language || "ar");
  const [dialect, setDialect] = useState<VoiceDialect | null>(initial?.dialect || "hijazi");
  const [voiceId, setVoiceId] = useState(
    initial?.voice_id || (voices.length > 0 ? voices[0].voice_id : ""),
  );
  const [voiceIdEn, setVoiceIdEn] = useState<string | null>(initial?.voice_id_en || null);
  const [maxConcurrentCalls, setMaxConcurrentCalls] = useState<number>(
    initial?.max_concurrent_calls || 1,
  );
  const [noAnswerMessage, setNoAnswerMessage] = useState<string>(initial?.no_answer_message || "");
  const [outboundGreeting, setOutboundGreeting] = useState<string>(
    initial?.outbound_greeting || "",
  );
  const [greeting, setGreeting] = useState(
    initial?.greeting || (mode === "quick" ? defaultTemplate.greeting.ar : ""),
  );
  const [instructions, setInstructions] = useState(
    initial?.instructions || (mode === "quick" ? defaultTemplate.instructions.ar : ""),
  );
  const [maxCallSeconds, setMaxCallSeconds] = useState(
    initial?.max_call_seconds || Math.min(300, limits.max_call_seconds),
  );
  const [isDefault, setIsDefault] = useState(initial?.is_default ?? true);
  const [isActive, setIsActive] = useState(initial?.is_active ?? true);
  const [documentIds, setDocumentIds] = useState<string[]>(initial?.document_ids || []);
  const [toolIds, setToolIds] = useState<string[]>(initial?.tool_ids || []);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const disabled = !canManage || isPending;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled) return;

    if (!name.trim() || name.trim().length < 2 || name.trim().length > 60) {
      setErrorMsg(t("voice.agents.nameRequired", "Name must be between 2 and 60 characters"));
      return;
    }

    if (!voiceId) {
      setErrorMsg(t("voice.agents.voiceMismatch", "Please select a voice"));
      return;
    }

    if (greeting.length > 300) {
      setErrorMsg(t("voice.agents.greetingTooLong", "Greeting must be at most 300 characters"));
      return;
    }

    if (outboundGreeting.length > 500) {
      setErrorMsg(
        t(
          "voice.agents.outboundGreetingTooLong",
          "Outbound greeting must be at most 500 characters",
        ),
      );
      return;
    }

    if (noAnswerMessage.length > 500) {
      setErrorMsg(
        t(
          "voice.agents.noAnswerMessageTooLong",
          "No answer message must be at most 500 characters",
        ),
      );
      return;
    }

    if (instructions.length > 6000) {
      setErrorMsg(
        t("voice.agents.instructionsTooLong", "Instructions must be at most 6000 characters"),
      );
      return;
    }

    setErrorMsg(null);

    const payload: VoiceAgentInput = {
      name: name.trim(),
      language,
      dialect: language === "en" ? null : dialect,
      voice_id: voiceId,
      voice_id_en: language === "auto" || language === "en" ? voiceIdEn || null : null,
      max_concurrent_calls: maxConcurrentCalls,
      no_answer_message: noAnswerMessage.trim() || null,
      outbound_greeting: outboundGreeting.trim() || null,
      greeting: greeting.trim(),
      instructions: instructions.trim(),
      max_call_seconds: maxCallSeconds,
      is_default: isDefault,
      is_active: isActive,
      document_ids: documentIds,
      tool_ids: toolIds,
    };

    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} className={cn("space-y-6", className)}>
      {errorMsg && (
        <div className="flex items-center gap-2 p-3 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <AgentBasicInfoSection
        name={name}
        onNameChange={setName}
        language={language}
        onLanguageChange={setLanguage}
        dialect={dialect}
        onDialectChange={setDialect}
        voiceId={voiceId}
        onVoiceIdChange={setVoiceId}
        voiceIdEn={voiceIdEn}
        onVoiceIdEnChange={setVoiceIdEn}
        greeting={greeting}
        onGreetingChange={setGreeting}
        voices={voices}
        disabled={disabled}
      />

      {mode === "full" && (
        <AgentInstructionsSection
          language={language}
          templates={templates}
          instructions={instructions}
          onInstructionsChange={setInstructions}
          maxCallSeconds={maxCallSeconds}
          onMaxCallSecondsChange={setMaxCallSeconds}
          maxConcurrentCalls={maxConcurrentCalls}
          onMaxConcurrentCallsChange={setMaxConcurrentCalls}
          outboundGreeting={outboundGreeting}
          onOutboundGreetingChange={setOutboundGreeting}
          noAnswerMessage={noAnswerMessage}
          onNoAnswerMessageChange={setNoAnswerMessage}
          limits={limits}
          onApplyTemplate={(tpl) => {
            const langKey = language === "en" ? "en" : "ar";
            setGreeting(tpl.greeting[langKey] || tpl.greeting.ar || "");
            setInstructions(tpl.instructions[langKey] || tpl.instructions.ar || "");
            if (!name.trim()) {
              setName(tpl.name[langKey] || tpl.name.ar || "");
            }
          }}
          disabled={disabled}
        />
      )}

      {mode === "full" && (
        <AgentResourcesSection
          documents={documents}
          documentIds={documentIds}
          onDocumentIdsChange={setDocumentIds}
          tools={tools}
          toolIds={toolIds}
          onToolIdsChange={setToolIds}
          disabled={disabled}
        />
      )}

      {/* Switches & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 sm:p-6 rounded-xl border border-border dark:border-border/70 bg-card">
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-2">
            <Switch
              id="agent-active"
              checked={isActive}
              onCheckedChange={setIsActive}
              disabled={disabled}
            />
            <Label htmlFor="agent-active" className="cursor-pointer text-sm">
              {isActive
                ? t("voice.agents.active", "Active")
                : t("voice.agents.inactive", "Inactive")}
            </Label>
          </div>

          <div className="flex items-center gap-2">
            <Switch
              id="agent-default"
              checked={isDefault}
              onCheckedChange={setIsDefault}
              disabled={disabled}
            />
            <Label htmlFor="agent-default" className="cursor-pointer text-sm">
              {t("voice.agents.default", "Default Agent")}
            </Label>
          </div>
        </div>

        {canManage && (
          <Button type="submit" disabled={isPending} className="gap-2 w-full sm:w-auto">
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{t("voice.agents.save", "Save Agent")}</span>
          </Button>
        )}
      </div>
    </form>
  );
}
