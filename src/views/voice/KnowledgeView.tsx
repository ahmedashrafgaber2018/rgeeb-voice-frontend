"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, UploadCloud, Search } from "lucide-react";
import { PageLoadingSkeleton } from "@/components/dashboard/loading-skeleton";
import TranslatedErrorFallback from "@/components/dashboard/TranslatedErrorFallback";
import { DocumentDropzone } from "@/components/voice/DocumentDropzone";
import { DocumentsTable } from "@/components/voice/DocumentsTable";
import { TestQuestionBox } from "@/components/voice/TestQuestionBox";
import {
  useVoiceDocuments,
  useVoiceAgents,
  useVoiceTenant,
  useVoiceMutations,
} from "@/services/voice/queries";
import { useVoicePermission } from "@/hooks/useVoicePermission";
import { queryKeys, POLL_INTERVALS } from "@/lib/queryKeys";
import { voiceErrorMessage } from "@/services/voiceService";
import { toast } from "sonner";
import type { VoiceDocument } from "@/types/voice";

export default function KnowledgeView() {
  const { t } = useTranslation();
  const { manage } = useVoicePermission();
  const qc = useQueryClient();

  const {
    data: tenant,
    isLoading: isTenantLoading,
    error: tenantError,
    refetch: refetchTenant,
  } = useVoiceTenant();

  const {
    data: documents = [],
    isLoading: isDocsLoading,
    error: docsError,
    refetch: refetchDocs,
  } = useVoiceDocuments();

  const { data: agentsData, isLoading: isAgentsLoading } = useVoiceAgents();
  const { deleteDocument } = useVoiceMutations();

  const agents = agentsData?.agents || [];

  if (isTenantLoading || isDocsLoading || isAgentsLoading) {
    return <PageLoadingSkeleton />;
  }

  if (tenantError || docsError || !tenant) {
    return (
      <TranslatedErrorFallback
        error={((tenantError || docsError) as Error) || new Error("Failed to load knowledge base")}
        reset={() => {
          refetchTenant();
          refetchDocs();
        }}
      />
    );
  }

  const handleDocumentUploaded = (doc: VoiceDocument) => {
    qc.invalidateQueries({ queryKey: queryKeys.voice.documents() });
    qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
  };

  const handleDeleteDocument = async (id: string) => {
    try {
      await deleteDocument.mutateAsync(id);
      await qc.invalidateQueries({ queryKey: queryKeys.voice.documents() });
      await qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
      toast.success(t("voice.knowledge.deleted", "Document deleted"));
    } catch (err: unknown) {
      const msg = voiceErrorMessage(err, (k, d) => t(k, d));
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {t("voice.knowledge.title", "Knowledge Base")}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
          {t(
            "voice.knowledge.subtitle",
            "Upload reference materials, menus, and FAQs for your agent to answer caller inquiries.",
          )}
        </p>
      </div>

      {/* Upload Zone & Test Question */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {manage && (
          <div className="lg:col-span-6 space-y-2">
            <DocumentDropzone
              agents={agents}
              maxMb={tenant.limits.max_document_mb}
              maxCount={tenant.limits.max_documents}
              currentCount={documents.length}
              onUploaded={handleDocumentUploaded}
            />
          </div>
        )}

        <div className={manage ? "lg:col-span-6" : "lg:col-span-12"}>
          <TestQuestionBox />
        </div>
      </div>

      {/* Documents Table */}
      <div className="space-y-3 pt-4 border-t border-border dark:border-border/70">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary" />
            <h2 className="font-bold text-base text-foreground">
              {t("voice.knowledge.uploadedDocs", "Indexed Documents")} ({documents.length}/
              {tenant.limits.max_documents})
            </h2>
          </div>
        </div>

        <DocumentsTable
          documents={documents}
          agents={agents}
          canManage={manage}
          onDelete={handleDeleteDocument}
        />
      </div>
    </div>
  );
}
