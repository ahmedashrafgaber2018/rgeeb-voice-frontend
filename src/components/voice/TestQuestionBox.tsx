"use client";

import * as React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Search, Sparkles, FileText, AlertCircle, Loader2 } from "lucide-react";
import { Input } from "@ahmedashrafgaber2018/ui";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import { searchVoiceDocuments, voiceErrorMessage } from "@/services/voiceService";
import type { VoiceSearchHit } from "@/types/voice";
import { toast } from "sonner";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface TestQuestionBoxProps {
  className?: string;
}

export function TestQuestionBox({ className }: TestQuestionBoxProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<VoiceSearchHit[] | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed || isLoading) return;

    if (trimmed.length > 500) {
      toast.error(t("voice.knowledge.queryTooLong", "Query must be at most 500 characters"));
      return;
    }

    setIsLoading(true);
    try {
      const hits = await searchVoiceDocuments(trimmed);
      setResults(hits);
    } catch (err: unknown) {
      toast.error(voiceErrorMessage(err, (k, d) => t(k, d)));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className={cn(
        "rounded-2xl border border-border dark:border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs",
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-primary" />
        <h3 className="font-bold text-base text-foreground">
          {t("voice.knowledge.askTitle", "Test Knowledge Retrieval")}
        </h3>
      </div>
      <p className="text-xs text-muted-foreground">
        {t(
          "voice.knowledge.askSubtitle",
          "Ask any question as a caller would. Test how documents match and verify chunk snippets.",
        )}
      </p>

      <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(
              "voice.knowledge.askPlaceholder",
              "e.g. What are your restaurant working hours?",
            )}
            maxLength={500}
            disabled={isLoading}
            className="text-xs sm:text-sm pe-8 bg-background dark:bg-card border-border dark:border-border/70"
          />
        </div>

        <Button
          type="submit"
          disabled={isLoading || !query.trim()}
          className="gap-2 shrink-0 w-full sm:w-auto"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Search className="w-4 h-4" />
          )}
          <span>{t("voice.knowledge.ask", "Ask")}</span>
        </Button>
      </form>

      {/* Results view */}
      {results !== null && (
        <div className="pt-2 space-y-3">
          {results.length === 0 ? (
            <div className="p-4 rounded-xl border border-dashed border-border dark:border-border/60 bg-muted/20 dark:bg-muted/10 text-center text-xs text-muted-foreground space-y-1">
              <AlertCircle className="w-4 h-4 mx-auto text-muted-foreground/60" />
              <p className="font-medium">
                {t(
                  "voice.knowledge.noMatch",
                  "No document answers this. Upload one that covers it.",
                )}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              <span className="text-xs font-semibold text-muted-foreground">
                {t("voice.knowledge.answeredBy", "Matched Sources:")}
              </span>

              {results.map((hit, index) => {
                const scorePct = Math.round(hit.score * 100);
                const isBest = index === 0;

                return (
                  <div
                    key={`${hit.document_id}-${index}`}
                    className={cn(
                      "p-3.5 rounded-xl border transition-all text-xs space-y-1.5",
                      isBest
                        ? "border-primary/40 dark:border-primary/50 bg-primary/5 dark:bg-primary/15 ring-1 ring-primary/20 dark:ring-primary/40"
                        : "border-border dark:border-border/60 bg-muted/30 dark:bg-muted/10",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span className="font-semibold text-foreground truncate">
                          {hit.filename}
                        </span>
                        {isBest && (
                          <Badge className="bg-primary/20 text-primary border-primary/30 text-[10px] py-0 px-1.5">
                            {t("voice.knowledge.bestMatch", "Best Match")}
                          </Badge>
                        )}
                      </div>

                      <span className="font-mono text-xs font-semibold text-primary shrink-0">
                        {scorePct}%
                      </span>
                    </div>

                    <p className="text-muted-foreground text-xs leading-relaxed italic border-s-2 border-border ps-2 py-0.5">
                      "{hit.snippet}"
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
