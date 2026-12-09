"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Copy, Check, Eye, EyeOff, RefreshCw } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Input } from "@ahmedashrafgaber2018/ui";
import { Label } from "@ahmedashrafgaber2018/ui";
import { toast } from "sonner";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface SecretFieldProps {
  value?: string;
  oneTime?: boolean;
  masked?: boolean;
  onReplace?: (next: string) => void;
  label: string;
  id: string;
  disabled?: boolean;
  className?: string;
}

export function SecretField({
  value = "",
  oneTime = false,
  masked = false,
  onReplace,
  label,
  id,
  disabled = false,
  className,
}: SecretFieldProps) {
  const { t } = useTranslation();
  const [internalSecret, setInternalSecret] = useState<string>(value);
  const [copied, setCopied] = useState(false);
  const [isRevealed, setIsRevealed] = useState(!masked);
  const [isReplacing, setIsReplacing] = useState(false);
  const [replacementValue, setReplacementValue] = useState("");

  useEffect(() => {
    setInternalSecret(value);
  }, [value]);

  // Clean up secret from state on unmount if oneTime
  useEffect(() => {
    return () => {
      if (oneTime) {
        setInternalSecret("");
      }
    };
  }, [oneTime]);

  const handleCopy = async () => {
    const toCopy = isReplacing ? replacementValue : internalSecret;
    if (!toCopy) return;

    try {
      await navigator.clipboard.writeText(toCopy);
      setCopied(true);
      toast.success(t("voice.install.copied", "Copied to clipboard"));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("common.copyFailed", "Failed to copy"));
    }
  };

  const handleStartReplace = () => {
    setIsReplacing(true);
    setReplacementValue("");
  };

  const handleCancelReplace = () => {
    setIsReplacing(false);
    setReplacementValue("");
  };

  const handleConfirmReplace = () => {
    if (!replacementValue.trim()) return;
    if (onReplace) {
      onReplace(replacementValue.trim());
    }
    setInternalSecret(replacementValue.trim());
    setIsReplacing(false);
  };

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between">
        <Label htmlFor={id} className="text-xs sm:text-sm font-medium text-foreground">
          {label}
        </Label>
        {oneTime && (
          <span className="text-[11px] font-medium text-status-warning bg-status-warning/10 px-2 py-0.5 rounded-md border border-status-warning/20">
            {t("voice.install.shownOnce", "Shown only once")}
          </span>
        )}
      </div>

      <div className="relative flex items-center gap-2">
        {isReplacing ? (
          <div className="flex-1 flex items-center gap-2">
            <Input
              id={id}
              type="text"
              value={replacementValue}
              onChange={(e) => setReplacementValue(e.target.value)}
              placeholder={t("voice.tools.token", "Enter new secret...")}
              className="font-mono text-sm"
              autoFocus
            />
            <Button
              type="button"
              size="sm"
              variant="default"
              onClick={handleConfirmReplace}
              disabled={!replacementValue.trim()}
            >
              {t("common.apply", "Apply")}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={handleCancelReplace}>
              {t("common.cancel", "Cancel")}
            </Button>
          </div>
        ) : (
          <>
            <div className="relative flex-1 flex items-center">
              <Input
                id={id}
                type={isRevealed ? "text" : "password"}
                value={internalSecret}
                readOnly
                disabled={disabled}
                dir="ltr"
                className={cn(
                  "font-mono text-xs sm:text-sm bg-muted/40 select-all border-input pe-20 ps-3 h-10",
                  masked && "tracking-widest",
                )}
              />
              <div className="absolute end-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {!oneTime && (
                  <button
                    type="button"
                    onClick={() => setIsRevealed(!isRevealed)}
                    aria-label={isRevealed ? t("common.hide", "Hide") : t("common.show", "Show")}
                    className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-md"
                  >
                    {isRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                )}
                <Button
                  type="button"
                  variant={copied ? "secondary" : "ghost"}
                  size="sm"
                  onClick={handleCopy}
                  disabled={disabled || !internalSecret}
                  className={cn(
                    "h-7 px-2.5 gap-1.5 text-xs font-sans font-medium transition-all",
                    copied
                      ? "text-status-success bg-status-success/10 hover:bg-status-success/20"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted",
                  )}
                  aria-label={t("voice.install.copy", "Copy")}
                  title={t("voice.install.copy", "Copy")}
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-status-success" />
                      <span className="text-status-success">
                        {t("voice.install.copied", "Copied")}
                      </span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{t("voice.install.copy", "Copy")}</span>
                    </>
                  )}
                </Button>
              </div>
            </div>

            {masked && onReplace && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleStartReplace}
                disabled={disabled}
                className="gap-1.5 h-10 shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t("voice.tools.replaceSecret", "Replace")}</span>
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
