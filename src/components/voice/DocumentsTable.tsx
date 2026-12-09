"use client";

import * as React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FileText, Trash2, Loader2, AlertTriangle } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@ahmedashrafgaber2018/ui";
import { DocumentStatusChip } from "@/components/voice/DocumentStatusChip";
import { formatBytes, formatDateTime } from "@/lib/voice/format";
import { isAr } from "@/lib/i18n";
import type { VoiceDocument, VoiceAgent } from "@/types/voice";

export interface DocumentsTableProps {
  documents: VoiceDocument[];
  agents: VoiceAgent[];
  canManage: boolean;
  onDelete: (id: string) => Promise<void>;
  isLoading?: boolean;
  className?: string;
}

export function DocumentsTable({
  documents,
  agents,
  canManage,
  onDelete,
  isLoading = false,
  className,
}: DocumentsTableProps) {
  const { t, i18n } = useTranslation();
  const isArabic = isAr(i18n);

  const [deletingDoc, setDeletingDoc] = useState<VoiceDocument | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const agentMap = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const a of agents) {
      map.set(a.agent_id, a.name);
    }
    return map;
  }, [agents]);

  const handleConfirmDelete = async () => {
    if (!deletingDoc) return;
    setIsDeleting(true);
    try {
      await onDelete(deletingDoc.id);
      setDeletingDoc(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const columns: DataTableColumn<VoiceDocument>[] = [
    {
      key: "filename",
      header: t("common.name", "Filename"),
      render: (doc) => (
        <div className="flex items-center gap-2.5">
          <FileText className="w-4 h-4 text-primary shrink-0" />
          <span className="font-semibold text-xs sm:text-sm text-foreground truncate max-w-xs">
            {doc.filename}
          </span>
        </div>
      ),
    },
    {
      key: "size",
      header: t("common.fileSize", "Size"),
      render: (doc) => (
        <span className="text-muted-foreground text-xs font-mono">{formatBytes(doc.bytes)}</span>
      ),
    },
    {
      key: "chunks",
      header: t("voice.knowledge.chunksCol", "Chunks"),
      render: (doc) => (
        <span className="text-foreground text-xs font-mono font-medium">{doc.chunks}</span>
      ),
    },
    {
      key: "status",
      header: t("common.status", "Status"),
      render: (doc) => <DocumentStatusChip status={doc.status} error={doc.error} />,
    },
    {
      key: "agents",
      header: t("voice.knowledge.agents", "Assigned Agents"),
      render: (doc) => {
        if (!doc.agent_ids || doc.agent_ids.length === 0) {
          return (
            <span className="text-muted-foreground text-xs">
              {t("voice.knowledge.allAgents", "All Agents")}
            </span>
          );
        }
        return (
          <div className="flex flex-wrap gap-1">
            {doc.agent_ids.map((id) => (
              <Badge key={id} variant="outline" className="text-[10px] py-0 px-1.5">
                {agentMap.get(id) || id}
              </Badge>
            ))}
          </div>
        );
      },
    },
    {
      key: "created_at",
      header: t("common.uploaded", "Uploaded"),
      render: (doc) => (
        <span className="text-muted-foreground text-xs">
          {formatDateTime(doc.created_at, isArabic ? "ar-SA" : "en-US")}
        </span>
      ),
    },
  ];

  if (canManage) {
    columns.push({
      key: "actions",
      header: "",
      headClassName: "text-end",
      cellClassName: "text-end",
      render: (doc) => (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setDeletingDoc(doc)}
          className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
          aria-label={t("voice.knowledge.delete", "Delete document")}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      ),
    });
  }

  return (
    <div className={className}>
      <DataTable
        columns={columns}
        data={documents}
        isLoading={isLoading}
        emptyMessage={t("voice.knowledge.noDocs", "No documents uploaded yet")}
        emptyDescription={t(
          "voice.knowledge.noDocsHint",
          "Upload PDF, Word, or text files to train your voice agent's knowledge base.",
        )}
      />

      {/* Delete confirmation dialog */}
      <Dialog open={!!deletingDoc} onOpenChange={(val) => !val && setDeletingDoc(null)}>
        <DialogContent className="w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto sm:rounded-2xl dark:border-border/70 dark:bg-card">
          <DialogHeader>
            <div className="flex items-center gap-2 text-destructive mb-1">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <DialogTitle>{t("voice.knowledge.delete", "Delete Document")}</DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground">
              {t(
                "voice.knowledge.deleteConfirm",
                "Are you sure you want to delete {{name}}? Knowledge chunks and embeddings will be removed permanently.",
                { name: deletingDoc?.filename },
              )}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingDoc(null)}
              disabled={isDeleting}
              className="w-full sm:w-auto dark:border-border/70"
            >
              {t("common.cancel", "Cancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="gap-2 w-full sm:w-auto"
            >
              {isDeleting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{t("common.delete", "Delete")}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
