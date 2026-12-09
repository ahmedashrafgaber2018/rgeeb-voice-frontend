"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { FileText, Wrench } from "lucide-react";
import { Button, Checkbox, Input, cn } from "@ahmedashrafgaber2018/ui";
import type { VoiceDocument, VoiceTool } from "@/types/voice";

export interface AgentResourcesSectionProps {
  documents: VoiceDocument[];
  documentIds: string[];
  onDocumentIdsChange: React.Dispatch<React.SetStateAction<string[]>>;
  tools: VoiceTool[];
  toolIds: string[];
  onToolIdsChange: React.Dispatch<React.SetStateAction<string[]>>;
  disabled: boolean;
}

export function AgentResourcesSection({
  documents,
  documentIds,
  onDocumentIdsChange,
  tools,
  toolIds,
  onToolIdsChange,
  disabled,
}: AgentResourcesSectionProps) {
  const { t } = useTranslation();
  const [docSearch, setDocSearch] = React.useState("");

  const filteredDocs = documents.filter((d) =>
    d.filename.toLowerCase().includes(docSearch.toLowerCase()),
  );

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Documents */}
      <div className="space-y-3 p-4 sm:p-6 rounded-xl border border-border dark:border-border/70 bg-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            <h3 className="font-semibold text-sm text-foreground">
              {t("voice.agents.documents", "Knowledge Documents")}
            </h3>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 text-xs"
            onClick={() => {
              if (documentIds.length === documents.length) onDocumentIdsChange([]);
              else onDocumentIdsChange(documents.map((d) => d.id));
            }}
          >
            {documentIds.length === documents.length
              ? t("common.deselectAll", "Deselect All")
              : t("voice.agents.allDocuments", "Select All")}
          </Button>
        </div>

        {documents.length > 5 && (
          <Input
            placeholder={t("common.search", "Search documents...")}
            value={docSearch}
            onChange={(e) => setDocSearch(e.target.value)}
            className="h-8 text-xs bg-background dark:bg-card border-border dark:border-border/70"
          />
        )}

        <div className="max-h-48 overflow-y-auto space-y-2 pe-1">
          {filteredDocs.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center">
              {t("voice.knowledge.noDocs", "No documents uploaded yet")}
            </p>
          ) : (
            filteredDocs.map((doc) => {
              const checked = documentIds.includes(doc.id);
              return (
                <label
                  key={doc.id}
                  className={cn(
                    "flex items-center gap-2.5 p-2 rounded-lg border text-xs cursor-pointer transition-colors",
                    checked
                      ? "border-primary/40 dark:border-primary/50 bg-primary/5 dark:bg-primary/15"
                      : "border-border dark:border-border/60 hover:bg-muted/40",
                  )}
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(c) => {
                      if (c) onDocumentIdsChange((prev) => [...prev, doc.id]);
                      else onDocumentIdsChange((prev) => prev.filter((id) => id !== doc.id));
                    }}
                    disabled={disabled}
                  />
                  <span className="truncate flex-1 font-medium">{doc.filename}</span>
                </label>
              );
            })
          )}
        </div>
      </div>

      {/* Tools */}
      <div className="space-y-3 p-4 sm:p-6 rounded-xl border border-border dark:border-border/70 bg-card">
        <div className="flex items-center gap-2">
          <Wrench className="w-4 h-4 text-primary" />
          <h3 className="font-semibold text-sm text-foreground">
            {t("voice.agents.tools", "Integration Tools")}
          </h3>
        </div>

        <div className="max-h-48 overflow-y-auto space-y-2 pe-1">
          {tools.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center">
              {t("voice.tools.noTools", "No integration tools created")}
            </p>
          ) : (
            tools.map((tool) => {
              const checked = toolIds.includes(tool.tool_id);
              return (
                <label
                  key={tool.tool_id}
                  className={cn(
                    "flex items-center gap-2.5 p-2 rounded-lg border text-xs cursor-pointer transition-colors",
                    checked
                      ? "border-primary/40 dark:border-primary/50 bg-primary/5 dark:bg-primary/15"
                      : "border-border dark:border-border/60 hover:bg-muted/40",
                  )}
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(c) => {
                      if (c) onToolIdsChange((prev) => [...prev, tool.tool_id]);
                      else onToolIdsChange((prev) => prev.filter((id) => id !== tool.tool_id));
                    }}
                    disabled={disabled}
                  />
                  <div className="truncate flex-1">
                    <div className="font-medium font-mono">{tool.name}</div>
                    <div className="text-[11px] text-muted-foreground truncate">
                      {tool.description}
                    </div>
                  </div>
                </label>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
