"use client";

import * as React from "react";
import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Loader2, Wrench, AlertCircle, Save, Link as LinkIcon, Code } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Input } from "@ahmedashrafgaber2018/ui";
import { Label } from "@ahmedashrafgaber2018/ui";
import { Textarea } from "@ahmedashrafgaber2018/ui";
import { Switch } from "@ahmedashrafgaber2018/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ahmedashrafgaber2018/ui";
import { ToolParamsEditor } from "@/components/voice/ToolParamsEditor";
import { ToolHeadersEditor } from "@/components/voice/ToolHeadersEditor";
import { ToolAuthFields } from "@/components/voice/ToolAuthFields";
import { validateToolName, validateToolUrl, extractUrlPlaceholders } from "@/lib/voice/validation";
import type {
  VoiceTool,
  VoiceToolInput,
  VoiceHttpMethod,
  VoiceToolParam,
  VoiceToolAuth,
} from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface ToolFormProps {
  initial?: VoiceTool;
  existingNames: string[];
  onSubmit: (input: VoiceToolInput) => void;
  onGenerateParams?: (description: string) => Promise<VoiceToolParam[]>;
  isPending: boolean;
  canManage: boolean;
  className?: string;
}

const HTTP_METHODS: VoiceHttpMethod[] = ["GET", "POST", "PUT", "PATCH", "DELETE"];

export function ToolForm({
  initial,
  existingNames,
  onSubmit,
  onGenerateParams,
  isPending,
  canManage,
  className,
}: ToolFormProps) {
  const { t } = useTranslation();

  const [name, setName] = useState(initial?.name || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [method, setMethod] = useState<VoiceHttpMethod>(initial?.method || "GET");
  const [url, setUrl] = useState(initial?.url || "");
  const [urlTouched, setUrlTouched] = useState(false);
  const [isActive, setIsActive] = useState(initial?.is_active ?? true);

  const [params, setParams] = useState<VoiceToolParam[]>(initial?.params || []);
  const [headersNew, setHeadersNew] = useState<Record<string, string>>({});
  const [authPayload, setAuthPayload] = useState<VoiceToolAuth | undefined>(
    initial ? undefined : { type: "none" },
  );

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const urlCheck = React.useMemo(() => validateToolUrl(url), [url]);

  const handleGenerateParams = async (): Promise<VoiceToolParam[]> => {
    if (!onGenerateParams || !description.trim()) return [];
    return onGenerateParams(description.trim());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || isPending) return;

    const trimmedName = name.trim().toLowerCase();

    // 1. Name validation
    if (!validateToolName(trimmedName)) {
      setErrorMsg(
        t(
          "voice.tools.nameInvalid",
          "Tool name must be 3-40 lowercase characters, numbers or underscores starting with a letter.",
        ),
      );
      return;
    }

    // Uniqueness check (excluding initial name when editing)
    const isEditing = !!initial;
    if (
      (!isEditing || trimmedName !== initial.name.toLowerCase()) &&
      existingNames.map((n) => n.toLowerCase()).includes(trimmedName)
    ) {
      setErrorMsg(t("voice.tools.nameTaken", "A tool with this name already exists."));
      return;
    }

    // 2. Description validation
    if (!description.trim() || description.trim().length < 10 || description.trim().length > 500) {
      setErrorMsg(
        t("voice.tools.descriptionHint", "Description must be between 10 and 500 characters."),
      );
      return;
    }

    // 3. URL validation
    const urlValidation = validateToolUrl(url);
    if (!urlValidation.valid) {
      setUrlTouched(true);
      const key = urlValidation.errorKey
        ? `voice.tools.${urlValidation.errorKey}`
        : "voice.tools.urlInvalid";
      setErrorMsg(t(key, urlValidation.defaultMessage || "Invalid URL"));
      return;
    }

    // 4. URL placeholder cross-check
    const placeholders = extractUrlPlaceholders(url);
    const paramNames = params.map((p) => p.name);
    for (const ph of placeholders) {
      if (!paramNames.includes(ph)) {
        setErrorMsg(
          t(
            "voice.tools.urlParamMissing",
            "URL placeholder '{{{param}}}' is not defined in parameters list.",
            { param: ph },
          ),
        );
        return;
      }
    }

    setErrorMsg(null);

    // Build payload: only send headersNew if there are replaced or new headers
    const payload: VoiceToolInput = {
      name: trimmedName,
      description: description.trim(),
      method,
      url: url.trim(),
      params,
      is_active: isActive,
    };

    if (Object.keys(headersNew).length > 0) {
      payload.headers = headersNew;
    }

    if (authPayload !== undefined) {
      payload.auth = authPayload;
    }

    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} className={cn("space-y-6", className)}>
      {errorMsg && (
        <div className="flex items-center gap-2 p-3 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Basic Settings */}
      <div className="space-y-5 p-5 sm:p-6 rounded-2xl border border-border dark:border-border/70 bg-card shadow-xs">
        <div className="flex items-center gap-2">
          <Wrench className="w-4 h-4 text-primary" />
          <h3 className="font-bold text-base text-foreground">
            {t("voice.tools.generalInfo", "Tool Configuration")}
          </h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <div className="sm:col-span-3 space-y-1.5">
            <Label htmlFor="tool-name">
              {t("voice.tools.name", "Tool Name (snake_case)")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              id="tool-name"
              value={name}
              onChange={(e) => setName(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
              placeholder="e.g. check_order_status"
              maxLength={40}
              disabled={!canManage || isPending}
              dir="ltr"
              className="font-mono text-xs sm:text-sm"
              required
            />
            <p className="text-[11px] text-muted-foreground">
              {t("voice.tools.nameHint", "The agent invokes this tool by its exact name.")}
            </p>
          </div>

          <div className="sm:col-span-1 space-y-1.5">
            <Label htmlFor="tool-method">{t("voice.tools.method", "HTTP Method")}</Label>
            <Select
              value={method}
              onValueChange={(val) => setMethod(val as VoiceHttpMethod)}
              disabled={!canManage || isPending}
            >
              <SelectTrigger id="tool-method" className="font-mono font-bold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {HTTP_METHODS.map((m) => (
                  <SelectItem key={m} value={m} className="font-mono font-bold">
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tool-url">
            {t("voice.tools.url", "Endpoint URL (https only)")}{" "}
            <span className="text-destructive">*</span>
          </Label>
          <div className="relative">
            <Input
              id="tool-url"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              onBlur={() => setUrlTouched(true)}
              placeholder="https://api.myrestaurant.com/v1/orders/{order_id}"
              disabled={!canManage || isPending}
              dir="ltr"
              className={cn(
                "font-mono text-xs sm:text-sm",
                urlTouched &&
                  !urlCheck.valid &&
                  "border-destructive focus-visible:ring-destructive",
              )}
              required
            />
          </div>
          {urlTouched && !urlCheck.valid ? (
            <p className="text-[11px] font-medium text-destructive flex items-center gap-1.5 mt-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>
                {t(
                  urlCheck.errorKey ? `voice.tools.${urlCheck.errorKey}` : "voice.tools.urlInvalid",
                  urlCheck.defaultMessage || "Invalid URL",
                )}
              </span>
            </p>
          ) : (
            <p className="text-[11px] text-muted-foreground">
              {t(
                "voice.tools.urlHint",
                "You can insert placeholders like {order_id} that match parameter names below.",
              )}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="tool-desc">
              {t("voice.tools.description", "Agent Description")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <span className="text-xs text-muted-foreground font-mono">
              {description.length}/500
            </span>
          </div>
          <Textarea
            id="tool-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t(
              "voice.tools.descriptionPlaceholder",
              "Instructs the agent when to call this tool (e.g. Call this to check the delivery status of an order).",
            )}
            maxLength={500}
            rows={3}
            disabled={!canManage || isPending}
            required
          />
        </div>
      </div>

      {/* Parameters */}
      <div className="p-5 sm:p-6 rounded-2xl border border-border bg-card shadow-xs">
        <ToolParamsEditor
          params={params}
          onChange={setParams}
          onGenerateWithAi={onGenerateParams ? handleGenerateParams : undefined}
          canGenerate={description.trim().length >= 10}
          disabled={!canManage || isPending}
        />
      </div>

      {/* Headers */}
      <div className="p-5 sm:p-6 rounded-2xl border border-border dark:border-border/70 bg-card shadow-xs">
        <ToolHeadersEditor
          initialHeaders={initial?.headers}
          onChange={setHeadersNew}
          disabled={!canManage || isPending}
        />
      </div>

      {/* Auth */}
      <ToolAuthFields
        initialAuth={initial?.auth}
        onChange={setAuthPayload}
        disabled={!canManage || isPending}
      />

      {/* Active and Save */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5 sm:p-6 rounded-2xl border border-border dark:border-border/70 bg-card shadow-xs">
        <div className="flex items-center gap-2.5">
          <Switch
            id="tool-active"
            checked={isActive}
            onCheckedChange={setIsActive}
            disabled={!canManage || isPending}
          />
          <Label htmlFor="tool-active" className="cursor-pointer text-sm font-medium">
            {isActive
              ? t("voice.tools.active", "Tool Active")
              : t("voice.tools.inactive", "Tool Inactive")}
          </Label>
        </div>

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
          <Button
            variant="outline"
            asChild
            type="button"
            disabled={isPending}
            className="w-full sm:w-auto dark:border-border/70"
          >
            <Link href="/dashboard/tools">{t("common.cancel", "Cancel")}</Link>
          </Button>

          {canManage && (
            <Button type="submit" disabled={isPending} className="gap-2 w-full sm:w-auto">
              {isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{t("voice.tools.save", "Save Tool")}</span>
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}
