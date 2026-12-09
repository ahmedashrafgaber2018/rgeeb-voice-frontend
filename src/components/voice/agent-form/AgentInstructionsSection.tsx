"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Label, Slider, Textarea } from "@ahmedashrafgaber2018/ui";
import { InstructionTemplates } from "@/components/voice/InstructionTemplates";
import type { VoiceAgentTemplate, VoiceLanguage, VoiceTenantLimits } from "@/types/voice";

export interface AgentInstructionsSectionProps {
  language: VoiceLanguage;
  templates: VoiceAgentTemplate[];
  instructions: string;
  onInstructionsChange: (value: string) => void;
  maxCallSeconds: number;
  onMaxCallSecondsChange: (value: number) => void;
  maxConcurrentCalls: number;
  onMaxConcurrentCallsChange: (value: number) => void;
  outboundGreeting: string;
  onOutboundGreetingChange: (value: string) => void;
  noAnswerMessage: string;
  onNoAnswerMessageChange: (value: string) => void;
  limits: VoiceTenantLimits;
  onApplyTemplate: (
    tpl: Pick<VoiceAgentTemplate, "key" | "name" | "greeting" | "instructions">,
  ) => void;
  disabled: boolean;
}

export function AgentInstructionsSection({
  language,
  templates,
  instructions,
  onInstructionsChange,
  maxCallSeconds,
  onMaxCallSecondsChange,
  maxConcurrentCalls,
  onMaxConcurrentCallsChange,
  outboundGreeting,
  onOutboundGreetingChange,
  noAnswerMessage,
  onNoAnswerMessageChange,
  limits,
  onApplyTemplate,
  disabled,
}: AgentInstructionsSectionProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-4 p-4 sm:p-6 rounded-xl border border-border dark:border-border/70 bg-card">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h3 className="font-semibold text-base text-foreground">
            {t("voice.agents.instructions", "Agent Instructions & Prompt")}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {t(
              "voice.agents.instructionsHint",
              "Define your agent's persona, rules, and handling flow.",
            )}
          </p>
        </div>
        <span className="text-xs text-muted-foreground self-end sm:self-auto">
          {instructions.length}/6000
        </span>
      </div>

      <InstructionTemplates
        language={language}
        templates={templates}
        onSelect={onApplyTemplate}
        disabled={disabled}
      />

      <Textarea
        value={instructions}
        onChange={(e) => onInstructionsChange(e.target.value)}
        rows={8}
        maxLength={6000}
        className="font-mono text-xs sm:text-sm leading-relaxed"
        disabled={disabled}
        placeholder={t(
          "voice.agents.instructionsPlaceholder",
          "You are a helpful assistant for...",
        )}
      />

      <div className="space-y-2 pt-2 border-t border-border dark:border-border/60">
        <div className="flex items-center justify-between text-sm">
          <Label htmlFor="call-duration-slider">
            {t("voice.agents.maxCall", "Max Call Duration")}
          </Label>
          <span className="font-semibold text-primary">
            {maxCallSeconds} {t("voice.agents.seconds", "seconds")} (
            {Math.round(maxCallSeconds / 60)} {t("voice.agents.minuteUnit", "min")})
          </span>
        </div>
        <Slider
          id="call-duration-slider"
          min={60}
          max={limits.max_call_seconds}
          step={30}
          value={[maxCallSeconds]}
          onValueChange={([val]) => onMaxCallSecondsChange(val)}
          disabled={disabled}
          className="py-2"
        />
      </div>

      <div className="space-y-2 pt-2 border-t border-border dark:border-border/60">
        <div className="flex items-center justify-between text-sm">
          <Label htmlFor="concurrent-calls-slider">
            {t("voice.agents.maxConcurrentCalls", "Max Concurrent Calls")}
          </Label>
          <span className="font-semibold text-primary">
            {maxConcurrentCalls} / {limits.max_concurrent_calls}
          </span>
        </div>
        <Slider
          id="concurrent-calls-slider"
          min={1}
          max={limits.max_concurrent_calls}
          step={1}
          value={[maxConcurrentCalls]}
          onValueChange={([val]) => onMaxConcurrentCallsChange(val)}
          disabled={disabled}
          className="py-2"
        />
      </div>

      <div className="space-y-1.5 pt-2 border-t border-border dark:border-border/60">
        <div className="flex items-center justify-between">
          <Label htmlFor="agent-outbound-greeting">
            {t("voice.agents.outboundGreeting", "Outbound Greeting (Optional)")}
          </Label>
          <span className="text-xs text-muted-foreground">{outboundGreeting.length}/500</span>
        </div>
        <Textarea
          id="agent-outbound-greeting"
          value={outboundGreeting}
          onChange={(e) => onOutboundGreetingChange(e.target.value)}
          placeholder={t(
            "voice.agents.outboundGreetingPlaceholder",
            "Spoken instead of standard greeting on automated outbound calls...",
          )}
          rows={2}
          maxLength={500}
          disabled={disabled}
        />
      </div>

      <div className="space-y-1.5 pt-2 border-t border-border dark:border-border/60">
        <div className="flex items-center justify-between">
          <Label htmlFor="agent-no-answer">
            {t("voice.agents.noAnswerMessage", "No-Answer Voicemail Message (Optional)")}
          </Label>
          <span className="text-xs text-muted-foreground">{noAnswerMessage.length}/500</span>
        </div>
        <Textarea
          id="agent-no-answer"
          value={noAnswerMessage}
          onChange={(e) => onNoAnswerMessageChange(e.target.value)}
          placeholder={t(
            "voice.agents.noAnswerMessagePlaceholder",
            "Message left when user is unreachable or busy...",
          )}
          rows={2}
          maxLength={500}
          disabled={disabled}
        />
      </div>
    </div>
  );
}
