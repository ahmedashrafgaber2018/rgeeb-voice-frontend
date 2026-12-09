"use client";

import * as React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, X, Globe, AlertCircle } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Input } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import { validateDomain, normalizeDomains } from "@/lib/voice/validation";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface DomainsEditorProps {
  value: string[];
  onChange: (domains: string[]) => void;
  max?: number;
  disabled?: boolean;
  error?: string;
  className?: string;
}

export function DomainsEditor({
  value = [],
  onChange,
  max = 20,
  disabled = false,
  error,
  className,
}: DomainsEditorProps) {
  const { t } = useTranslation();
  const [newDomain, setNewDomain] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);

  const handleAddDomain = () => {
    const trimmed = newDomain.trim().toLowerCase();
    if (!trimmed) return;

    if (!validateDomain(trimmed)) {
      setInputError(
        t("voice.install.domainInvalid", "Enter a domain like example.com or *.example.com"),
      );
      return;
    }

    if (value.includes(trimmed)) {
      setNewDomain("");
      setInputError(null);
      return;
    }

    if (value.length >= max) {
      setInputError(
        t("voice.install.domainMax", "Maximum of {{max}} domains allowed", {
          max,
        }),
      );
      return;
    }

    const updated = normalizeDomains([...value, trimmed]);
    onChange(updated.domains);
    setNewDomain("");
    setInputError(null);
  };

  const handleRemoveDomain = (toRemove: string) => {
    if (disabled) return;
    onChange(value.filter((d) => d !== toRemove));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddDomain();
    }
  };

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Input
            value={newDomain}
            onChange={(e) => {
              setNewDomain(e.target.value);
              if (inputError) setInputError(null);
            }}
            onKeyDown={handleKeyDown}
            placeholder={t("voice.install.domainPlaceholder", "e.g. example.com or *.myshop.com")}
            disabled={disabled || value.length >= max}
            className="text-xs sm:text-sm font-mono"
          />
        </div>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={handleAddDomain}
          disabled={disabled || !newDomain.trim() || value.length >= max}
          className="gap-1.5 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t("common.add", "Add")}</span>
        </Button>
      </div>

      {(inputError || error) && (
        <div className="flex items-center gap-1.5 text-xs text-destructive font-medium">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{inputError || error}</span>
        </div>
      )}

      {/* Domain chips */}
      {value.length > 0 ? (
        <div className="flex flex-wrap gap-2 pt-1">
          {value.map((domain) => (
            <Badge
              key={domain}
              variant="secondary"
              className="gap-1.5 py-1 px-2.5 text-xs font-mono font-normal bg-muted border border-border"
            >
              <Globe className="w-3 h-3 text-muted-foreground shrink-0" />
              <span>{domain}</span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemoveDomain(domain)}
                  className="ms-1 text-muted-foreground hover:text-foreground transition-colors p-0.5 rounded-full"
                  aria-label={t("common.delete", "Remove")}
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </Badge>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground italic">
          {t("voice.install.noDomains", "No domains restricted yet (open to all).")}
        </p>
      )}
    </div>
  );
}
