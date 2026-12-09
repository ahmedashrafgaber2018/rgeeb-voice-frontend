"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import {
  Utensils,
  Coffee,
  Stethoscope,
  Wrench,
  Building2,
  ShoppingBag,
  Sparkles,
  Bot,
} from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { INDUSTRY_TEMPLATES, type IndustryTemplateKey } from "@/lib/voice/instructionTemplates";
import type { VoiceAgentTemplate, VoiceLanguage } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface InstructionTemplatesProps {
  language: VoiceLanguage;
  onSelect: (template: {
    key: string;
    name: { ar: string; en: string };
    greeting: { ar: string; en: string };
    instructions: { ar: string; en: string };
  }) => void;
  templates?: VoiceAgentTemplate[];
  disabled?: boolean;
  className?: string;
}

const TEMPLATE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  restaurant: Utensils,
  cafe: Coffee,
  clinic: Stethoscope,
  car_service: Wrench,
  carService: Wrench,
  real_estate: Building2,
  realEstate: Building2,
  retail: ShoppingBag,
  customer_support: Bot,
};

export function InstructionTemplates({
  language,
  onSelect,
  templates = [],
  disabled = false,
  className,
}: InstructionTemplatesProps) {
  const { t } = useTranslation();

  const langKey = language === "en" ? "en" : "ar";
  const hasServerTemplates = templates && templates.length > 0;

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <Sparkles className="w-3.5 h-3.5 text-primary" />
        <span>{t("voice.agents.templates", "Templates by industry:")}</span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {hasServerTemplates
          ? templates.map((template) => {
              const Icon = TEMPLATE_ICONS[template.key] || Bot;
              const title = template.name?.[langKey] || template.name?.ar || template.key;
              const desc =
                template.description?.[langKey] ||
                template.description?.ar ||
                template.description?.en ||
                "";

              return (
                <Button
                  key={template.key}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={disabled}
                  title={desc}
                  onClick={() => onSelect(template)}
                  className="h-7 text-xs gap-1.5 px-2.5 rounded-lg border-border hover:border-primary/50 hover:bg-primary/5 transition-colors"
                >
                  <Icon className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span>{title}</span>
                </Button>
              );
            })
          : (Object.keys(INDUSTRY_TEMPLATES) as IndustryTemplateKey[]).map((key) => {
              const template = INDUSTRY_TEMPLATES[key];
              const Icon = TEMPLATE_ICONS[key] || Sparkles;

              return (
                <Button
                  key={key}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={disabled}
                  onClick={() => onSelect(template)}
                  className="h-7 text-xs gap-1.5 px-2.5 rounded-lg border-border hover:border-primary/50 hover:bg-primary/5 transition-colors"
                >
                  <Icon className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span>{t(template.labelKey, template.name[langKey])}</span>
                </Button>
              );
            })}
      </div>
    </div>
  );
}
