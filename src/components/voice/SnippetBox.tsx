"use client";

import * as React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Copy, Check, Code2, Terminal } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Tabs, TabsList, TabsTrigger } from "@ahmedashrafgaber2018/ui";
import { toast } from "sonner";
import { buildFrameworkSnippet } from "@/lib/voice/snippet";
import { cn } from "@ahmedashrafgaber2018/ui";

export type SnippetFramework = "html" | "wordpress" | "shopify" | "salla" | "nextjs";

export interface SnippetBoxProps {
  code: string;
  onCopied?: () => void;
  defaultFramework?: SnippetFramework;
  className?: string;
}

const FRAMEWORKS: Array<{ id: SnippetFramework; labelKey: string; fallback: string }> = [
  { id: "html", labelKey: "voice.install.frameworks.html", fallback: "HTML" },
  { id: "nextjs", labelKey: "voice.install.frameworks.nextjs", fallback: "Next.js" },
  { id: "salla", labelKey: "voice.install.frameworks.salla", fallback: "Salla" },
  { id: "shopify", labelKey: "voice.install.frameworks.shopify", fallback: "Shopify" },
  { id: "wordpress", labelKey: "voice.install.frameworks.wordpress", fallback: "WordPress" },
];

export function SnippetBox({
  code,
  onCopied,
  defaultFramework = "html",
  className,
}: SnippetBoxProps) {
  const { t } = useTranslation();
  const [framework, setFramework] = useState<SnippetFramework>(defaultFramework);
  const [copied, setCopied] = useState(false);

  const formattedCode = buildFrameworkSnippet(framework, code);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedCode);
      setCopied(true);
      toast.success(t("voice.install.copied", "Copied to clipboard"));
      if (onCopied) onCopied();
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("common.copyFailed", "Failed to copy code"));
    }
  };

  return (
    <div
      className={cn("rounded-xl border border-border bg-card overflow-hidden shadow-xs", className)}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-border bg-muted/40 px-3.5 sm:px-4 py-2.5">
        <div className="overflow-x-auto scrollbar-none pb-1 sm:pb-0 -mx-1 px-1 max-w-full">
          <Tabs
            value={framework}
            onValueChange={(val) => setFramework(val as SnippetFramework)}
            className="w-auto"
          >
            <TabsList className="h-8 bg-background/80 border border-border p-0.5 inline-flex w-max">
              {FRAMEWORKS.map((fw) => (
                <TabsTrigger
                  key={fw.id}
                  value={fw.id}
                  onClick={() => setFramework(fw.id)}
                  className="shrink-0 text-xs px-2.5 h-7 data-[state=active]:bg-muted data-[state=active]:text-foreground"
                >
                  {t(fw.labelKey, fw.fallback)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleCopy}
          className="h-8 gap-1.5 text-xs bg-background hover:bg-accent shrink-0 self-end sm:self-auto"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-status-success" />
              <span>{t("voice.install.copied", "Copied")}</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>{t("voice.install.copy", "Copy code")}</span>
            </>
          )}
        </Button>
      </div>

      <div className="relative p-3.5 sm:p-4 bg-muted/20">
        <pre className="font-mono text-xs sm:text-sm text-foreground overflow-x-auto whitespace-pre-wrap break-words sm:break-normal leading-relaxed select-all">
          <code>{formattedCode}</code>
        </pre>
      </div>
    </div>
  );
}
