"use client";

import * as React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Trash2, Sparkles, Loader2, Code2 } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Input } from "@ahmedashrafgaber2018/ui";
import { Switch } from "@ahmedashrafgaber2018/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ahmedashrafgaber2018/ui";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@ahmedashrafgaber2018/ui";
import type { VoiceToolParam, VoiceToolParamType } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface ToolParamsEditorProps {
  params: VoiceToolParam[];
  onChange: (next: VoiceToolParam[]) => void;
  onGenerateWithAi?: () => Promise<VoiceToolParam[]>;
  canGenerate?: boolean;
  disabled?: boolean;
  className?: string;
}

export function ToolParamsEditor({
  params,
  onChange,
  onGenerateWithAi,
  canGenerate = false,
  disabled = false,
  className,
}: ToolParamsEditorProps) {
  const { t } = useTranslation();
  const [isGenerating, setIsGenerating] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);

  const handleAddParam = () => {
    onChange([
      ...params,
      {
        name: `param_${params.length + 1}`,
        type: "string",
        required: true,
        description: "",
      },
    ]);
  };

  const handleUpdateParam = <K extends keyof VoiceToolParam>(
    index: number,
    field: K,
    value: VoiceToolParam[K],
  ) => {
    const updated = [...params];
    updated[index] = {
      ...updated[index],
      [field]: value,
    };
    onChange(updated);
  };

  const handleRemoveParam = (index: number) => {
    onChange(params.filter((_, idx) => idx !== index));
  };

  const executeAiGeneration = async () => {
    if (!onGenerateWithAi) return;
    setIsGenerating(true);
    try {
      const generated = await onGenerateWithAi();
      if (generated && generated.length > 0) {
        onChange(generated);
      }
    } finally {
      setIsGenerating(false);
      setConfirmModalOpen(false);
    }
  };

  const handleAiClick = () => {
    if (params.length > 0) {
      setConfirmModalOpen(true);
    } else {
      executeAiGeneration();
    }
  };

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Code2 className="w-4 h-4 text-primary" />
          <label className="text-sm font-semibold text-foreground">
            {t("voice.tools.params", "Tool Parameters (Arguments)")}
          </label>
        </div>

        <div className="flex items-center gap-2">
          {onGenerateWithAi && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || !canGenerate || isGenerating}
              onClick={handleAiClick}
              className="h-8 text-xs gap-1.5"
            >
              {isGenerating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-primary" />
              )}
              <span>{t("voice.tools.generate", "Generate with AI")}</span>
            </Button>
          )}

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleAddParam}
            disabled={disabled}
            className="h-8 text-xs gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t("common.add", "Add Param")}</span>
          </Button>
        </div>
      </div>

      {params.length === 0 ? (
        <div className="py-8 px-4 rounded-xl border border-dashed border-border text-center space-y-2">
          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
            <Code2 className="w-4 h-4" />
          </div>
          <p className="text-xs font-medium text-foreground">
            {t("voice.tools.noParams", "No parameters defined for this tool.")}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {t(
              "voice.tools.noParamsHint",
              "Add parameters manually or use AI generation based on the tool description.",
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {params.map((param, index) => (
            <div
              key={index}
              className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-3"
            >
              <div className="grid gap-3 sm:grid-cols-12 items-center">
                <div className="sm:col-span-5">
                  <Input
                    value={param.name}
                    onChange={(e) =>
                      handleUpdateParam(
                        index,
                        "name",
                        e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""),
                      )
                    }
                    placeholder={t("voice.tools.param.name", "param_name")}
                    disabled={disabled}
                    className="font-mono text-xs h-8"
                  />
                </div>

                <div className="sm:col-span-3">
                  <Select
                    value={param.type}
                    onValueChange={(val) =>
                      handleUpdateParam(index, "type", val as VoiceToolParamType)
                    }
                    disabled={disabled}
                  >
                    <SelectTrigger className="h-8 text-xs font-mono">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="string">string</SelectItem>
                      <SelectItem value="number">number</SelectItem>
                      <SelectItem value="boolean">boolean</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="sm:col-span-3 flex items-center gap-2">
                  <Switch
                    checked={param.required}
                    onCheckedChange={(c) => handleUpdateParam(index, "required", c)}
                    disabled={disabled}
                  />
                  <span className="text-xs text-muted-foreground">
                    {param.required
                      ? t("voice.tools.param.required", "Required")
                      : t("common.optional", "Optional")}
                  </span>
                </div>

                <div className="sm:col-span-1 text-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveParam(index)}
                    disabled={disabled}
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    aria-label={t("common.delete", "Delete")}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>

              <Input
                value={param.description}
                onChange={(e) => handleUpdateParam(index, "description", e.target.value)}
                placeholder={t(
                  "voice.tools.param.description",
                  "Description for AI agent (e.g. Phone number in E.164 format)",
                )}
                disabled={disabled}
                className="text-xs h-8"
              />
            </div>
          ))}
        </div>
      )}

      {/* Confirmation dialog for AI parameter replacement */}
      <Dialog open={confirmModalOpen} onOpenChange={setConfirmModalOpen}>
        <DialogContent className="max-w-md sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              {t("voice.tools.generateConfirmTitle", "Replace Parameters?")}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {t(
                "voice.tools.generateConfirm",
                "Replace the current parameters with the generated ones?",
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmModalOpen(false)}
              disabled={isGenerating}
            >
              {t("common.cancel", "Cancel")}
            </Button>
            <Button
              type="button"
              onClick={executeAiGeneration}
              disabled={isGenerating}
              className="gap-2"
            >
              {isGenerating && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{t("voice.tools.replace", "Replace")}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
