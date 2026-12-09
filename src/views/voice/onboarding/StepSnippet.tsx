"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Code2 } from "lucide-react";
import { SnippetBox } from "@/components/voice/SnippetBox";
import type { VoiceWidgetSnippet } from "@/types/voice";

export interface StepSnippetProps {
  snippetData?: VoiceWidgetSnippet;
  onCopied: () => void;
  isDone: boolean;
}

export function StepSnippet({ snippetData, onCopied, isDone }: StepSnippetProps) {
  const { t } = useTranslation();

  const code =
    snippetData?.snippet ||
    `<script src="https://voice-runtime.rgeeb.com/widget.js" data-key="pk_live_sample" async></script>`;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-foreground">
          {t("voice.onboarding.step3", "3. Copy the Website Snippet")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t(
            "voice.onboarding.step3Hint",
            "Embed this single script tag into your website to enable the floating call orb for your visitors.",
          )}
        </p>
      </div>

      {isDone && (
        <div className="flex items-center gap-2 p-3 rounded-xl border border-status-success/30 bg-status-success/10 text-status-success text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            {t("voice.onboarding.snippetDone", "Publishable key and snippet are generated.")}
          </span>
        </div>
      )}

      <SnippetBox code={code} onCopied={onCopied} />
    </div>
  );
}
