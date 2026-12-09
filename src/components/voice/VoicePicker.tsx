"use client";

import * as React from "react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Volume2, VolumeX, Check, User } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import { useAudioPlayer } from "@/components/ai-assistant/useAudioPlayer";
import type { VoiceCatalogVoice, VoiceLanguage, VoiceDialect } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface VoicePickerProps {
  voices: VoiceCatalogVoice[];
  value: string;
  onChange: (voiceId: string) => void;
  language: VoiceLanguage;
  dialect: VoiceDialect | null;
  disabled?: boolean;
  className?: string;
}

export function VoicePicker({
  voices,
  value,
  onChange,
  language,
  dialect,
  disabled = false,
  className,
}: VoicePickerProps) {
  const { t } = useTranslation();
  const player = useAudioPlayer();

  const filteredVoices = useMemo(() => {
    if (!voices || voices.length === 0) return [];

    // Filter by language (if auto or ar, show ar voices; if en, show en voices)
    const targetLang = language === "auto" ? "ar" : language;
    let list = voices.filter((v) => v.language === targetLang);

    // If dialect is set, try matching dialect; if none match, keep all language voices
    if (dialect) {
      const dialectMatches = list.filter((v) => v.dialect === dialect);
      if (dialectMatches.length > 0) {
        list = dialectMatches;
      }
    }

    return list.length > 0 ? list : voices;
  }, [voices, language, dialect]);

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLDivElement>,
    voice: VoiceCatalogVoice,
    index: number,
  ) => {
    if (disabled) return;

    if (e.key === "Enter") {
      e.preventDefault();
      onChange(voice.voice_id);
    } else if (e.key === " " && voice.preview_url) {
      e.preventDefault();
      player.toggle(voice.preview_url, voice.voice_id);
    } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      const nextIndex = (index + 1) % filteredVoices.length;
      const nextEl = document.getElementById(`voice-card-${filteredVoices[nextIndex].voice_id}`);
      nextEl?.focus();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      const prevIndex = (index - 1 + filteredVoices.length) % filteredVoices.length;
      const prevEl = document.getElementById(`voice-card-${filteredVoices[prevIndex].voice_id}`);
      prevEl?.focus();
    }
  };

  if (!voices || voices.length === 0) {
    return (
      <div className="p-4 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground">
        {t("voice.agents.noVoices", "No voices available in catalog")}
      </div>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label={t("voice.agents.voice", "Voice")}
      className={cn("grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3", className)}
    >
      {filteredVoices.map((voice, idx) => {
        const isSelected = value === voice.voice_id;
        const isVoicePlaying = player.isPlaying && player.currentId === voice.voice_id;

        return (
          <div
            key={voice.voice_id}
            id={`voice-card-${voice.voice_id}`}
            role="radio"
            aria-checked={isSelected}
            tabIndex={disabled ? -1 : isSelected ? 0 : -1}
            onClick={() => {
              if (!disabled) onChange(voice.voice_id);
            }}
            onKeyDown={(e) => handleKeyDown(e, voice, idx)}
            className={cn(
              "relative flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer select-none",
              isSelected
                ? "border-primary bg-primary/5 ring-2 ring-primary/20 shadow-xs"
                : "border-border hover:border-primary/50 bg-card hover:bg-muted/40",
              disabled && "opacity-60 cursor-not-allowed hover:border-border hover:bg-card",
            )}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-xs shrink-0 font-medium",
                  isSelected
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {voice.gender === "female" ? "♀" : "♂"}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-sm text-foreground truncate">
                    {voice.name}
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                </div>

                <div className="flex items-center gap-1.5 mt-0.5">
                  <Badge variant="outline" className="text-[10px] px-1 py-0 h-4">
                    {voice.gender === "female"
                      ? t("voice.agents.female", "Female")
                      : t("voice.agents.male", "Male")}
                  </Badge>
                  {voice.dialect && (
                    <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4">
                      {t(`voice.agents.dialects.${voice.dialect}`, voice.dialect)}
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {voice.preview_url && (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                disabled={disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  if (voice.preview_url) {
                    player.toggle(voice.preview_url, voice.voice_id);
                  }
                }}
                className={cn(
                  "h-8 w-8 shrink-0 rounded-full",
                  isVoicePlaying && "text-primary bg-primary/10",
                )}
                aria-label={
                  isVoicePlaying ? t("voice.agents.stop", "Stop") : t("voice.agents.play", "Play")
                }
              >
                {isVoicePlaying ? (
                  <VolumeX className="w-4 h-4 animate-pulse" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
}
