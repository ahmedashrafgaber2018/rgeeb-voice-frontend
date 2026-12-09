"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { FileText, CheckCircle2 } from "lucide-react";
import { DocumentDropzone } from "@/components/voice/DocumentDropzone";
import type { VoiceTenant, VoiceAgent, VoiceDocument } from "@/types/voice";

export interface StepDocumentProps {
  tenant: VoiceTenant;
  agents: VoiceAgent[];
  onDocumentUploaded: (doc: VoiceDocument) => void;
  isDone: boolean;
}

export function StepDocument({ tenant, agents, onDocumentUploaded, isDone }: StepDocumentProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-foreground">
          {t("voice.onboarding.step1", "1. Upload a Knowledge Document")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t(
            "voice.onboarding.step1Hint",
            "Your AI agent reads this document (menus, policies, catalog, pricing) to answer caller questions accurately.",
          )}
        </p>
      </div>

      {isDone && (
        <div className="flex items-center gap-2 p-3 rounded-xl border border-status-success/30 bg-status-success/10 text-status-success text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            {t("voice.onboarding.docUploaded", "Document uploaded and indexed successfully!")}
          </span>
        </div>
      )}

      <DocumentDropzone
        agents={agents}
        maxMb={tenant.limits.max_document_mb}
        maxCount={tenant.limits.max_documents}
        currentCount={0}
        onUploaded={onDocumentUploaded}
      />
    </div>
  );
}
