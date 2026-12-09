"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import {
  PhoneCall,
  PhoneOff,
  AlertCircle,
  Clock,
  Ban,
  ArrowRightLeft,
  Globe,
  Radio,
  Phone,
  PhoneForwarded,
} from "lucide-react";
import { Badge } from "@ahmedashrafgaber2018/ui";
import { OUTCOME_TONE, toneClasses } from "@/components/voice/tones";
import type { VoiceCallOutcome, VoiceCallSource } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface OutcomeChipProps {
  outcome: VoiceCallOutcome;
  source?: VoiceCallSource;
  className?: string;
}

const OUTCOME_ICONS: Record<VoiceCallOutcome, React.ComponentType<{ className?: string }>> = {
  answered: PhoneCall,
  abandoned: PhoneOff,
  error: AlertCircle,
  quota: Clock,
  suspended: Ban,
  handoff: ArrowRightLeft,
};

const SOURCE_ICONS: Record<VoiceCallSource, React.ComponentType<{ className?: string }>> = {
  widget: Globe,
  test: Radio,
  phone: Phone,
  outbound: PhoneForwarded,
};

export function OutcomeChip({ outcome, source, className }: OutcomeChipProps) {
  const { t } = useTranslation();

  const tone = OUTCOME_TONE[outcome] || "muted";
  const OutcomeIcon = OUTCOME_ICONS[outcome] || PhoneCall;
  const SourceIcon = source ? SOURCE_ICONS[source] : null;

  return (
    <div className={cn("inline-flex items-center gap-1.5", className)}>
      <span
        className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border",
          toneClasses(tone),
        )}
      >
        <OutcomeIcon className="w-3.5 h-3.5 shrink-0" />
        <span>{t(`voice.calls.outcome.${outcome}`, outcome)}</span>
      </span>

      {source && SourceIcon && (
        <span
          className="text-muted-foreground p-0.5 rounded-md hover:text-foreground"
          title={t(`voice.calls.source.${source}`, source)}
        >
          <SourceIcon className="w-3.5 h-3.5" />
        </span>
      )}
    </div>
  );
}
