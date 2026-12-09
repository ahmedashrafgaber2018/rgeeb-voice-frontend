"use client";

import * as React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Trash2, Key, Shield } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Input } from "@ahmedashrafgaber2018/ui";
import { SecretField } from "@/components/voice/SecretField";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface HeaderRow {
  name: string;
  value: string;
  isSecret: boolean;
  isMasked: boolean;
}

export interface ToolHeadersEditorProps {
  initialHeaders?: Record<string, string>;
  onChange: (headersNew: Record<string, string>) => void;
  disabled?: boolean;
  className?: string;
}

export function ToolHeadersEditor({
  initialHeaders = {},
  onChange,
  disabled = false,
  className,
}: ToolHeadersEditorProps) {
  const { t } = useTranslation();

  const [rows, setRows] = useState<HeaderRow[]>(() => {
    return Object.entries(initialHeaders).map(([name, value]) => {
      const isMasked = value.includes("••••");
      return {
        name,
        value,
        isSecret: isMasked,
        isMasked,
      };
    });
  });

  const syncNewHeaders = (nextRows: HeaderRow[]) => {
    const newHeaders: Record<string, string> = {};
    for (const r of nextRows) {
      if (!r.name.trim()) continue;
      // If it's masked and untouched, omit it from save body!
      if (r.isMasked && r.value.includes("••••")) {
        continue;
      }
      newHeaders[r.name.trim()] = r.value;
    }
    onChange(newHeaders);
  };

  const handleAddRow = () => {
    const updated = [
      ...rows,
      {
        name: "",
        value: "",
        isSecret: false,
        isMasked: false,
      },
    ];
    setRows(updated);
    syncNewHeaders(updated);
  };

  const handleRemoveRow = (index: number) => {
    const updated = rows.filter((_, idx) => idx !== index);
    setRows(updated);
    syncNewHeaders(updated);
  };

  const handleUpdateField = (
    index: number,
    field: "name" | "value" | "isSecret",
    val: string | boolean,
  ) => {
    const updated = [...rows];
    updated[index] = {
      ...updated[index],
      [field]: val,
    };
    if (field === "value") {
      updated[index].isMasked = false;
    }
    setRows(updated);
    syncNewHeaders(updated);
  };

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Key className="w-4 h-4 text-primary" />
          <label className="text-sm font-semibold text-foreground">
            {t("voice.tools.headers", "HTTP Request Headers")}
          </label>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleAddRow}
          disabled={disabled}
          className="h-8 text-xs gap-1"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t("common.add", "Add Header")}</span>
        </Button>
      </div>

      {rows.length === 0 ? (
        <div className="py-8 px-4 rounded-xl border border-dashed border-border text-center space-y-2">
          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
            <Key className="w-4 h-4" />
          </div>
          <p className="text-xs font-medium text-foreground">
            {t("voice.tools.noHeaders", "No custom headers configured.")}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {t(
              "voice.tools.noHeadersHint",
              "Add custom HTTP headers if your API requires specific keys.",
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {rows.map((row, index) => (
            <div
              key={index}
              className="flex items-center gap-2.5 p-2 rounded-lg border border-border bg-muted/10 text-xs"
            >
              <div className="w-1/3">
                <Input
                  value={row.name}
                  onChange={(e) => handleUpdateField(index, "name", e.target.value)}
                  placeholder={t("voice.tools.headerName", "Header Name (e.g. X-Api-Key)")}
                  disabled={disabled}
                  className="font-mono text-xs h-8"
                />
              </div>

              <div className="flex-1">
                {row.isMasked ? (
                  <SecretField
                    id={`header-secret-${index}`}
                    label=""
                    value={row.value}
                    masked={true}
                    onReplace={(next) => handleUpdateField(index, "value", next)}
                    disabled={disabled}
                  />
                ) : (
                  <Input
                    type={row.isSecret ? "password" : "text"}
                    value={row.value}
                    onChange={(e) => handleUpdateField(index, "value", e.target.value)}
                    placeholder={t("voice.tools.headerValue", "Header Value")}
                    disabled={disabled}
                    className="font-mono text-xs h-8"
                  />
                )}
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => handleRemoveRow(index)}
                disabled={disabled}
                className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
                aria-label={t("common.delete", "Delete")}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
