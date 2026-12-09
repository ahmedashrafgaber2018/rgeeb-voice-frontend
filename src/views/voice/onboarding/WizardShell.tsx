"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Check, ArrowRight, ArrowLeft, Sparkles } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface WizardShellProps {
  currentStep: number;
  totalSteps?: number;
  doneMap: Record<number, boolean>;
  onStepChange: (step: number) => void;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
  onFinish: () => void;
  canProceed: boolean;
  children: React.ReactNode;
}

const STEP_KEYS = [
  { step: 1, labelKey: "voice.onboarding.step1", fallback: "Upload document" },
  { step: 2, labelKey: "voice.onboarding.step2", fallback: "Create agent" },
  { step: 3, labelKey: "voice.onboarding.step3", fallback: "Install snippet" },
  { step: 4, labelKey: "voice.onboarding.step4", fallback: "Test call" },
];

export function WizardShell({
  currentStep,
  totalSteps = 4,
  doneMap,
  onStepChange,
  onNext,
  onBack,
  onSkip,
  onFinish,
  canProceed,
  children,
}: WizardShellProps) {
  const { t } = useTranslation();

  const isLastStep = currentStep === totalSteps;

  return (
    <div className="max-w-4xl mx-auto space-y-8 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{t("voice.onboarding.title", "Welcome to Rgeeb Voice")}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
          {t("voice.onboarding.subtitle", "4 quick steps to launch your AI phone agent")}
        </h1>
      </div>

      {/* Stepper progress indicator */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
        {STEP_KEYS.map((s) => {
          const isDone = !!doneMap[s.step];
          const isCurrent = currentStep === s.step;

          return (
            <button
              key={s.step}
              type="button"
              onClick={() => onStepChange(s.step)}
              className={cn(
                "flex items-center gap-2.5 p-3 rounded-xl border text-start transition-all cursor-pointer",
                isCurrent
                  ? "border-primary bg-primary/5 dark:bg-primary/15 ring-2 ring-primary/20 dark:ring-primary/40 shadow-xs"
                  : isDone
                    ? "border-status-success/30 bg-status-success/5 hover:border-status-success/50"
                    : "border-border dark:border-border/60 bg-card hover:bg-muted/30 opacity-70",
              )}
            >
              <div
                className={cn(
                  "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0",
                  isDone
                    ? "bg-status-success text-white"
                    : isCurrent
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted dark:bg-muted/60 text-muted-foreground",
                )}
              >
                {isDone ? <Check className="w-4 h-4" /> : s.step}
              </div>

              <div className="min-w-0">
                <span className="block text-[11px] text-muted-foreground font-medium">
                  {t("common.step", "Step")} {s.step}
                </span>
                <span className="block text-xs font-semibold text-foreground truncate">
                  {t(s.labelKey, s.fallback)}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Step Content */}
      <div className="rounded-2xl border border-border dark:border-border/70 bg-card p-4 sm:p-6 lg:p-8 shadow-xs">
        {children}
      </div>

      {/* Bottom navigation actions */}
      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          disabled={currentStep === 1}
          className="gap-2 w-full sm:w-auto dark:border-border/70"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{t("common.back", "Back")}</span>
        </Button>

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            onClick={onSkip}
            className="text-muted-foreground hover:text-foreground text-xs w-full sm:w-auto"
          >
            {t("common.skip", "Skip for now")}
          </Button>

          {isLastStep ? (
            <Button
              type="button"
              variant="default"
              onClick={onFinish}
              className="gap-2 w-full sm:w-auto"
            >
              <span>{t("voice.onboarding.finish", "Go to Dashboard")}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Button>
          ) : (
            <Button
              type="button"
              variant="default"
              onClick={onNext}
              disabled={!canProceed}
              className="gap-2 w-full sm:w-auto"
            >
              <span>{t("common.next", "Next Step")}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
