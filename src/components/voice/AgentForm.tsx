"use client";

import * as React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader2, FileText, Wrench, AlertCircle } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Input } from "@ahmedashrafgaber2018/ui";
import { Label } from "@ahmedashrafgaber2018/ui";
import { Textarea } from "@ahmedashrafgaber2018/ui";
import { Switch } from "@ahmedashrafgaber2018/ui";
import { Slider } from "@ahmedashrafgaber2018/ui";
import { Checkbox } from "@ahmedashrafgaber2018/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ahmedashrafgaber2018/ui";
import { VoicePicker } from "@/components/voice/VoicePicker";
import { InstructionTemplates } from "@/components/voice/InstructionTemplates";
import { INDUSTRY_TEMPLATES } from "@/lib/voice/instructionTemplates";
import type {
  VoiceAgent,
  VoiceAgentInput,
  VoiceAgentTemplate,
  VoiceCatalogVoice,
  VoiceDocument,
  VoiceTool,
  VoiceTenantLimits,
  VoiceLanguage,
  VoiceDialect,
} from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface AgentFormProps {
  mode: "full" | "quick";
  initial?: VoiceAgent;
  voices: VoiceCatalogVoice[];
  documents: VoiceDocument[];
  tools: VoiceTool[];
  limits: VoiceTenantLimits;
  templates?: VoiceAgentTemplate[];
  onSubmit: (input: VoiceAgentInput) => void;
  isPending: boolean;
  canManage: boolean;
  className?: string;
}

const DIALECT_OPTIONS: Array<{ value: VoiceDialect; labelKey: string; fallback: string }> = [
  { value: "hijazi", labelKey: "voice.agents.dialects.hijazi", fallback: "Hijazi" },
  { value: "najdi", labelKey: "voice.agents.dialects.najdi", fallback: "Najdi" },
  { value: "gulf", labelKey: "voice.agents.dialects.gulf", fallback: "Gulf" },
  { value: "msa", labelKey: "voice.agents.dialects.msa", fallback: "Modern Standard Arabic" },
];

export function AgentForm({
  mode,
  initial,
  voices,
  documents,
  tools,
  limits,
  templates = [],
  onSubmit,
  isPending,
  canManage,
  className,
}: AgentFormProps) {
  const { t } = useTranslation();

  const defaultTemplate = INDUSTRY_TEMPLATES.restaurant;

  const [name, setName] = useState(initial?.name || "");
  const [language, setLanguage] = useState<VoiceLanguage>(initial?.language || "ar");
  const [dialect, setDialect] = useState<VoiceDialect | null>(initial?.dialect || "hijazi");
  const [voiceId, setVoiceId] = useState(
    initial?.voice_id || (voices.length > 0 ? voices[0].voice_id : ""),
  );
  const [voiceIdEn, setVoiceIdEn] = useState<string | null>(initial?.voice_id_en || null);
  const [maxConcurrentCalls, setMaxConcurrentCalls] = useState<number>(
    initial?.max_concurrent_calls || 1,
  );
  const [noAnswerMessage, setNoAnswerMessage] = useState<string>(initial?.no_answer_message || "");
  const [outboundGreeting, setOutboundGreeting] = useState<string>(
    initial?.outbound_greeting || "",
  );
  const [greeting, setGreeting] = useState(
    initial?.greeting || (mode === "quick" ? defaultTemplate.greeting.ar : ""),
  );
  const [instructions, setInstructions] = useState(
    initial?.instructions || (mode === "quick" ? defaultTemplate.instructions.ar : ""),
  );
  const [maxCallSeconds, setMaxCallSeconds] = useState(
    initial?.max_call_seconds || Math.min(300, limits.max_call_seconds),
  );
  const [isDefault, setIsDefault] = useState(initial?.is_default ?? true);
  const [isActive, setIsActive] = useState(initial?.is_active ?? true);
  const [documentIds, setDocumentIds] = useState<string[]>(initial?.document_ids || []);
  const [toolIds, setToolIds] = useState<string[]>(initial?.tool_ids || []);

  const [docSearch, setDocSearch] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || isPending) return;

    if (!name.trim() || name.trim().length < 2 || name.trim().length > 60) {
      setErrorMsg(t("voice.agents.nameRequired", "Name must be between 2 and 60 characters"));
      return;
    }

    if (!voiceId) {
      setErrorMsg(t("voice.agents.voiceMismatch", "Please select a voice"));
      return;
    }

    if (greeting.length > 300) {
      setErrorMsg(t("voice.agents.greetingTooLong", "Greeting must be at most 300 characters"));
      return;
    }

    if (outboundGreeting.length > 500) {
      setErrorMsg(
        t(
          "voice.agents.outboundGreetingTooLong",
          "Outbound greeting must be at most 500 characters",
        ),
      );
      return;
    }

    if (noAnswerMessage.length > 500) {
      setErrorMsg(
        t(
          "voice.agents.noAnswerMessageTooLong",
          "No answer message must be at most 500 characters",
        ),
      );
      return;
    }

    if (instructions.length > 6000) {
      setErrorMsg(
        t("voice.agents.instructionsTooLong", "Instructions must be at most 6000 characters"),
      );
      return;
    }

    setErrorMsg(null);

    const payload: VoiceAgentInput = {
      name: name.trim(),
      language,
      dialect: language === "en" ? null : dialect,
      voice_id: voiceId,
      voice_id_en: language === "auto" || language === "en" ? voiceIdEn || null : null,
      max_concurrent_calls: maxConcurrentCalls,
      no_answer_message: noAnswerMessage.trim() || null,
      outbound_greeting: outboundGreeting.trim() || null,
      greeting: greeting.trim(),
      instructions: instructions.trim(),
      max_call_seconds: maxCallSeconds,
      is_default: isDefault,
      is_active: isActive,
      document_ids: documentIds,
      tool_ids: toolIds,
    };

    onSubmit(payload);
  };

  const filteredDocs = documents.filter((d) =>
    d.filename.toLowerCase().includes(docSearch.toLowerCase()),
  );

  return (
    <form onSubmit={handleSubmit} className={cn("space-y-6", className)}>
      {errorMsg && (
        <div className="flex items-center gap-2 p-3 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Basic Settings */}
      <div className="space-y-4 p-4 sm:p-6 rounded-xl border border-border dark:border-border/70 bg-card">
        <h3 className="font-semibold text-base text-foreground">
          {t("voice.agents.basicInfo", "Basic Information")}
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="agent-name">
              {t("common.name", "Agent Name")} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="agent-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("voice.agents.namePlaceholder", "e.g. Sara - Receptionist")}
              disabled={!canManage || isPending}
              maxLength={60}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="agent-language">{t("voice.agents.language", "Language")}</Label>
            <Select
              value={language}
              onValueChange={(val) => {
                const newLang = val as VoiceLanguage;
                setLanguage(newLang);
                if (newLang === "en") setDialect(null);
                else if (!dialect) setDialect("hijazi");
              }}
              disabled={!canManage || isPending}
            >
              <SelectTrigger id="agent-language">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ar">
                  {t("voice.agents.languages.ar", "Arabic (العربية)")}
                </SelectItem>
                <SelectItem value="en">{t("voice.agents.languages.en", "English")}</SelectItem>
                <SelectItem value="auto">
                  {t("voice.agents.languages.auto", "Auto-detect (تلقائي)")}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {language !== "en" && (
          <div className="space-y-1.5">
            <Label htmlFor="agent-dialect">{t("voice.agents.dialect", "Dialect")}</Label>
            <Select
              value={dialect || "hijazi"}
              onValueChange={(val) => setDialect(val as VoiceDialect)}
              disabled={!canManage || isPending}
            >
              <SelectTrigger id="agent-dialect">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DIALECT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {t(opt.labelKey, opt.fallback)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="space-y-2">
          <Label>{t("voice.agents.voice", "Voice Model")}</Label>
          <VoicePicker
            voices={voices}
            value={voiceId}
            onChange={setVoiceId}
            language={language}
            dialect={dialect}
            disabled={!canManage || isPending}
          />
        </div>

        {(language === "auto" || language === "en") && (
          <div className="space-y-2">
            <Label>{t("voice.agents.voiceEn", "English Voice Model (For English Calls)")}</Label>
            <VoicePicker
              voices={voices.filter((v) => v.language === "en" || !v.dialect)}
              value={voiceIdEn || ""}
              onChange={(val) => setVoiceIdEn(val || null)}
              language="en"
              dialect={null}
              disabled={!canManage || isPending}
            />
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="agent-greeting">{t("voice.agents.greeting", "Greeting Phrase")}</Label>
            <span className="text-xs text-muted-foreground">{greeting.length}/300</span>
          </div>
          <Textarea
            id="agent-greeting"
            value={greeting}
            onChange={(e) => setGreeting(e.target.value)}
            placeholder={t(
              "voice.agents.greetingPlaceholder",
              "Initial words spoken when call connects...",
            )}
            rows={2}
            maxLength={300}
            disabled={!canManage || isPending}
          />
        </div>
      </div>

      {/* Instructions (Hidden in quick mode) */}
      {mode === "full" && (
        <div className="space-y-4 p-4 sm:p-6 rounded-xl border border-border dark:border-border/70 bg-card">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="font-semibold text-base text-foreground">
                {t("voice.agents.instructions", "Agent Instructions & Prompt")}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {t(
                  "voice.agents.instructionsHint",
                  "Define your agent's persona, rules, and handling flow.",
                )}
              </p>
            </div>
            <span className="text-xs text-muted-foreground self-end sm:self-auto">
              {instructions.length}/6000
            </span>
          </div>

          <InstructionTemplates
            language={language}
            templates={templates}
            onSelect={(tpl) => {
              const langKey = language === "en" ? "en" : "ar";
              setGreeting(tpl.greeting[langKey] || tpl.greeting.ar || "");
              setInstructions(tpl.instructions[langKey] || tpl.instructions.ar || "");
              if (!name.trim()) {
                setName(tpl.name[langKey] || tpl.name.ar || "");
              }
            }}
            disabled={!canManage || isPending}
          />

          <Textarea
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            rows={8}
            maxLength={6000}
            className="font-mono text-xs sm:text-sm leading-relaxed"
            disabled={!canManage || isPending}
            placeholder={t(
              "voice.agents.instructionsPlaceholder",
              "You are a helpful assistant for...",
            )}
          />

          <div className="space-y-2 pt-2 border-t border-border dark:border-border/60">
            <div className="flex items-center justify-between text-sm">
              <Label htmlFor="call-duration-slider">
                {t("voice.agents.maxCall", "Max Call Duration")}
              </Label>
              <span className="font-semibold text-primary">
                {maxCallSeconds} {t("voice.agents.seconds", "seconds")} (
                {Math.round(maxCallSeconds / 60)} {t("voice.agents.minuteUnit", "min")})
              </span>
            </div>
            <Slider
              id="call-duration-slider"
              min={60}
              max={limits.max_call_seconds}
              step={30}
              value={[maxCallSeconds]}
              onValueChange={([val]) => setMaxCallSeconds(val)}
              disabled={!canManage || isPending}
              className="py-2"
            />
          </div>

          <div className="space-y-2 pt-2 border-t border-border dark:border-border/60">
            <div className="flex items-center justify-between text-sm">
              <Label htmlFor="concurrent-calls-slider">
                {t("voice.agents.maxConcurrentCalls", "Max Concurrent Calls")}
              </Label>
              <span className="font-semibold text-primary">
                {maxConcurrentCalls} / {limits.max_concurrent_calls}
              </span>
            </div>
            <Slider
              id="concurrent-calls-slider"
              min={1}
              max={limits.max_concurrent_calls}
              step={1}
              value={[maxConcurrentCalls]}
              onValueChange={([val]) => setMaxConcurrentCalls(val)}
              disabled={!canManage || isPending}
              className="py-2"
            />
          </div>

          <div className="space-y-1.5 pt-2 border-t border-border dark:border-border/60">
            <div className="flex items-center justify-between">
              <Label htmlFor="agent-outbound-greeting">
                {t("voice.agents.outboundGreeting", "Outbound Greeting (Optional)")}
              </Label>
              <span className="text-xs text-muted-foreground">{outboundGreeting.length}/500</span>
            </div>
            <Textarea
              id="agent-outbound-greeting"
              value={outboundGreeting}
              onChange={(e) => setOutboundGreeting(e.target.value)}
              placeholder={t(
                "voice.agents.outboundGreetingPlaceholder",
                "Spoken instead of standard greeting on automated outbound calls...",
              )}
              rows={2}
              maxLength={500}
              disabled={!canManage || isPending}
            />
          </div>

          <div className="space-y-1.5 pt-2 border-t border-border dark:border-border/60">
            <div className="flex items-center justify-between">
              <Label htmlFor="agent-no-answer">
                {t("voice.agents.noAnswerMessage", "No-Answer Voicemail Message (Optional)")}
              </Label>
              <span className="text-xs text-muted-foreground">{noAnswerMessage.length}/500</span>
            </div>
            <Textarea
              id="agent-no-answer"
              value={noAnswerMessage}
              onChange={(e) => setNoAnswerMessage(e.target.value)}
              placeholder={t(
                "voice.agents.noAnswerMessagePlaceholder",
                "Message left when user is unreachable or busy...",
              )}
              rows={2}
              maxLength={500}
              disabled={!canManage || isPending}
            />
          </div>
        </div>
      )}

      {/* Documents & Tools Selection (Full mode only) */}
      {mode === "full" && (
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
                  if (documentIds.length === documents.length) setDocumentIds([]);
                  else setDocumentIds(documents.map((d) => d.id));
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
                          if (c) setDocumentIds((prev) => [...prev, doc.id]);
                          else setDocumentIds((prev) => prev.filter((id) => id !== doc.id));
                        }}
                        disabled={!canManage || isPending}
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
                          if (c) setToolIds((prev) => [...prev, tool.tool_id]);
                          else setToolIds((prev) => prev.filter((id) => id !== tool.tool_id));
                        }}
                        disabled={!canManage || isPending}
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
      )}

      {/* Switches & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 sm:p-6 rounded-xl border border-border dark:border-border/70 bg-card">
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-2">
            <Switch
              id="agent-active"
              checked={isActive}
              onCheckedChange={setIsActive}
              disabled={!canManage || isPending}
            />
            <Label htmlFor="agent-active" className="cursor-pointer text-sm">
              {isActive
                ? t("voice.agents.active", "Active")
                : t("voice.agents.inactive", "Inactive")}
            </Label>
          </div>

          <div className="flex items-center gap-2">
            <Switch
              id="agent-default"
              checked={isDefault}
              onCheckedChange={setIsDefault}
              disabled={!canManage || isPending}
            />
            <Label htmlFor="agent-default" className="cursor-pointer text-sm">
              {t("voice.agents.default", "Default Agent")}
            </Label>
          </div>
        </div>

        {canManage && (
          <Button type="submit" disabled={isPending} className="gap-2 w-full sm:w-auto">
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{t("voice.agents.save", "Save Agent")}</span>
          </Button>
        )}
      </div>
    </form>
  );
}
