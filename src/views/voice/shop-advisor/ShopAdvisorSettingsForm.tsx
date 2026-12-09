"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, Link2, Loader2, Save, Sparkles } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Input } from "@ahmedashrafgaber2018/ui";
import { Label } from "@ahmedashrafgaber2018/ui";
import { Textarea } from "@ahmedashrafgaber2018/ui";
import { Slider } from "@ahmedashrafgaber2018/ui";
import { Switch } from "@ahmedashrafgaber2018/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ahmedashrafgaber2018/ui";
import { VoicePicker } from "@/components/voice/VoicePicker";
import { cn } from "@ahmedashrafgaber2018/ui";
import {
  SHOP_COMMON_CURRENCIES,
  SHOP_CURRENCY_RE,
  SHOP_SLUG_MAX,
  suggestShopSlug,
  validateShopSlug,
} from "@/lib/voice/shopAdvisor";
import type {
  ShopAdvisor,
  ShopAdvisorCreateInput,
  ShopAdvisorUpdateInput,
} from "@/types/shopAdvisor";
import type { VoiceCatalogVoice, VoiceDialect, VoiceLanguage } from "@/types/voice";

const DIALECTS: Array<{ value: VoiceDialect; labelKey: string; fallback: string }> = [
  { value: "gulf", labelKey: "voice.agents.dialects.gulf", fallback: "Gulf" },
  { value: "najdi", labelKey: "voice.agents.dialects.najdi", fallback: "Najdi" },
  { value: "hijazi", labelKey: "voice.agents.dialects.hijazi", fallback: "Hijazi" },
  { value: "msa", labelKey: "voice.agents.dialects.msa", fallback: "Modern Standard Arabic" },
];

const NAME_MAX = 80;
const GREETING_MAX = 500;
const INSTRUCTIONS_MAX = 8000;
const MIN_CALL_SECONDS = 30;

export interface ShopAdvisorSettingsFormProps {
  mode: "create" | "edit";
  initial?: ShopAdvisor | null;
  voices: VoiceCatalogVoice[];
  /** Workspace call-length limit (`tenant.limits.max_call_seconds`). */
  maxCallLimit: number;
  /** Origin used for the hosted-link preview while typing a slug. */
  hostedOrigin: string;
  canManage: boolean;
  isPending: boolean;
  onCreate?: (input: ShopAdvisorCreateInput) => void;
  onUpdate?: (input: ShopAdvisorUpdateInput) => void;
}

/** Create form (empty state) and settings editor. Edit sends only the keys that changed. */
export function ShopAdvisorSettingsForm({
  mode,
  initial,
  voices,
  maxCallLimit,
  hostedOrigin,
  canManage,
  isPending,
  onCreate,
  onUpdate,
}: ShopAdvisorSettingsFormProps) {
  const { t } = useTranslation();
  const limit = Math.max(MIN_CALL_SECONDS, maxCallLimit || 300);

  const [name, setName] = React.useState(initial?.name ?? "");
  const [slug, setSlug] = React.useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = React.useState(mode === "edit");
  const [language, setLanguage] = React.useState<VoiceLanguage>(initial?.language ?? "ar");
  const [dialect, setDialect] = React.useState<VoiceDialect | null>(
    initial ? initial.dialect : "gulf",
  );
  const [voiceId, setVoiceId] = React.useState(initial?.voice_id ?? "");
  const [voiceIdEn, setVoiceIdEn] = React.useState<string>(initial?.voice_id_en ?? "");
  const [greeting, setGreeting] = React.useState(initial?.greeting ?? "");
  const [instructions, setInstructions] = React.useState(initial?.instructions ?? "");
  const [maxCall, setMaxCall] = React.useState(
    Math.min(initial?.max_call_seconds ?? Math.min(300, limit), limit),
  );
  const [isActive, setIsActive] = React.useState(initial?.is_active ?? true);
  const [currency, setCurrency] = React.useState(initial?.currency ?? "SAR");
  const [submitted, setSubmitted] = React.useState(false);

  // Re-seed when the saved advisor changes (after a save or a refetch).
  React.useEffect(() => {
    if (mode !== "edit" || !initial) return;
    setName(initial.name);
    setSlug(initial.slug);
    setLanguage(initial.language);
    setDialect(initial.dialect);
    setVoiceId(initial.voice_id);
    setVoiceIdEn(initial.voice_id_en ?? "");
    setGreeting(initial.greeting ?? "");
    setInstructions(initial.instructions ?? "");
    setMaxCall(Math.min(initial.max_call_seconds, limit));
    setIsActive(initial.is_active);
  }, [mode, initial, limit]);

  // Pick the first fitting voice when none is chosen (or the language changed under it).
  React.useEffect(() => {
    if (!voices.length) return;
    const target = language === "auto" ? null : language;
    const current = voices.find((v) => v.voice_id === voiceId);
    if (current && (!target || current.language === target)) return;
    const pool = target ? voices.filter((v) => v.language === target) : voices;
    const byDialect = dialect ? pool.find((v) => v.dialect === dialect) : undefined;
    const next = byDialect ?? pool[0];
    if (next && next.voice_id !== voiceId) setVoiceId(next.voice_id);
  }, [voices, language, dialect, voiceId]);

  const slugError = mode === "create" || slug !== initial?.slug ? validateShopSlug(slug) : null;
  const currencyError = mode === "create" && !SHOP_CURRENCY_RE.test(currency.trim().toUpperCase());
  const nameError = !name.trim();
  const voiceError = !voiceId;
  const invalid = Boolean(slugError || currencyError || nameError || voiceError);

  const slugMessage: Record<string, string> = {
    required: t("voice.shop.settings.slugRequired", "Choose a link name."),
    length: t("voice.shop.settings.slugLength", "Use 3–63 characters."),
    format: t(
      "voice.shop.settings.slugFormat",
      "Lowercase letters, numbers and single dashes only (e.g. my-store).",
    ),
    reserved: t("voice.shop.settings.slugReserved", "This name is reserved. Pick another one."),
  };

  const buildUpdate = (): ShopAdvisorUpdateInput => {
    if (!initial) return {};
    const out: ShopAdvisorUpdateInput = {};
    const nextDialect = language === "en" ? null : dialect;
    const nextVoiceEn = language === "auto" ? voiceIdEn || null : null;
    if (name.trim() !== initial.name) out.name = name.trim();
    if (slug.trim() !== initial.slug) out.slug = slug.trim();
    if (language !== initial.language) out.language = language;
    if (nextDialect !== initial.dialect) out.dialect = nextDialect;
    if (voiceId !== initial.voice_id) out.voice_id = voiceId;
    if (nextVoiceEn !== (initial.voice_id_en ?? null)) out.voice_id_en = nextVoiceEn;
    if (greeting.trim() !== (initial.greeting ?? "")) out.greeting = greeting.trim();
    if (instructions.trim() !== (initial.instructions ?? ""))
      out.instructions = instructions.trim();
    if (maxCall !== initial.max_call_seconds) out.max_call_seconds = maxCall;
    if (isActive !== initial.is_active) out.is_active = isActive;
    return out;
  };

  const pendingChanges = mode === "edit" ? Object.keys(buildUpdate()).length : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (invalid || !canManage) return;
    if (mode === "create") {
      onCreate?.({
        slug: slug.trim(),
        name: name.trim(),
        language,
        voice_id: voiceId,
        dialect: language === "en" ? null : dialect,
        ...(language === "auto" && voiceIdEn ? { voice_id_en: voiceIdEn } : {}),
        ...(greeting.trim() ? { greeting: greeting.trim() } : {}),
        ...(instructions.trim() ? { instructions: instructions.trim() } : {}),
        max_call_seconds: maxCall,
        is_active: isActive,
        currency: currency.trim().toUpperCase(),
      });
    } else {
      const update = buildUpdate();
      if (Object.keys(update).length) onUpdate?.(update);
    }
  };

  const disabled = !canManage || isPending;
  const hostedPreview = `${hostedOrigin}/voice/${slug.trim() || "…"}`;

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Identity */}
        <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
          <h3 className="font-semibold text-sm text-foreground">
            {t("voice.shop.settings.identity", "Identity & link")}
          </h3>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="shop-name">{t("voice.shop.settings.name", "Assistant name")}</Label>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {name.length}/{NAME_MAX}
              </span>
            </div>
            <Input
              id="shop-name"
              value={name}
              maxLength={NAME_MAX}
              disabled={disabled}
              placeholder={t("voice.shop.settings.namePlaceholder", "e.g. Reem")}
              aria-invalid={submitted && nameError}
              onChange={(e) => {
                setName(e.target.value);
                if (!slugTouched) setSlug(suggestShopSlug(e.target.value));
              }}
            />
            {submitted && nameError && (
              <p className="text-[11px] text-destructive">
                {t("voice.shop.settings.nameRequired", "Name is required.")}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="shop-slug">{t("voice.shop.settings.slug", "Page link")}</Label>
            <div
              className="flex items-stretch rounded-md border border-input bg-background focus-within:ring-2 focus-within:ring-ring overflow-hidden"
              dir="ltr"
            >
              <span className="hidden sm:flex items-center px-2.5 text-xs text-muted-foreground bg-muted/50 border-e border-input whitespace-nowrap">
                /voice/
              </span>
              <input
                id="shop-slug"
                value={slug}
                maxLength={SHOP_SLUG_MAX}
                disabled={disabled}
                spellCheck={false}
                autoCapitalize="none"
                autoComplete="off"
                aria-invalid={Boolean(slugError) && (submitted || slugTouched)}
                className="flex-1 min-w-0 bg-transparent px-3 py-2 text-sm font-mono outline-none disabled:opacity-50"
                placeholder="my-store"
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value.toLowerCase().replace(/\s+/g, "-"));
                }}
              />
            </div>
            {slugError && (submitted || slugTouched) ? (
              <p className="text-[11px] text-destructive">{slugMessage[slugError]}</p>
            ) : (
              <p
                className="flex items-center gap-1 text-[11px] text-muted-foreground truncate"
                dir="ltr"
              >
                <Link2 className="w-3 h-3 shrink-0" />
                <span className="truncate">{hostedPreview}</span>
              </p>
            )}
            {mode === "edit" && slug.trim() !== initial?.slug && !slugError && (
              <p className="text-[11px] text-status-warning">
                {t(
                  "voice.shop.settings.slugChangeWarning",
                  "The old link stops working as soon as you save.",
                )}
              </p>
            )}
          </div>

          {mode === "create" && (
            <div className="space-y-1.5">
              <Label htmlFor="shop-currency">{t("voice.shop.catalog.currency", "Currency")}</Label>
              <Input
                id="shop-currency"
                list="shop-currency-list"
                value={currency}
                maxLength={3}
                dir="ltr"
                disabled={disabled}
                className="font-mono uppercase w-32"
                aria-invalid={submitted && currencyError}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
              />
              <datalist id="shop-currency-list">
                {SHOP_COMMON_CURRENCIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <p
                className={cn(
                  "text-[11px]",
                  submitted && currencyError ? "text-destructive" : "text-muted-foreground",
                )}
              >
                {submitted && currencyError
                  ? t("voice.shop.catalog.currencyInvalid", "Use a 3-letter ISO code such as SAR.")
                  : t(
                      "voice.shop.settings.currencyHint",
                      "Prices are spoken in this currency. You can change it later from the catalog.",
                    )}
              </p>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/20 p-3">
            <div>
              <p className="text-sm font-medium text-foreground">
                {t("voice.shop.settings.active", "Accept calls")}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {t(
                  "voice.shop.settings.activeHint",
                  "When off, the public page and new calls stop. The catalog is kept.",
                )}
              </p>
            </div>
            <Switch
              checked={isActive}
              onCheckedChange={setIsActive}
              disabled={disabled}
              aria-label={t("voice.shop.settings.active", "Accept calls")}
            />
          </div>
        </div>

        {/* Voice */}
        <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
          <h3 className="font-semibold text-sm text-foreground">
            {t("voice.shop.settings.voice", "Language & voice")}
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="shop-language">{t("voice.agents.language", "Language")}</Label>
              <Select
                value={language}
                disabled={disabled}
                onValueChange={(v) => {
                  const next = v as VoiceLanguage;
                  setLanguage(next);
                  if (next === "en") setDialect(null);
                  else if (!dialect) setDialect("gulf");
                }}
              >
                <SelectTrigger id="shop-language">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ar">{t("voice.agents.languages.ar", "Arabic")}</SelectItem>
                  <SelectItem value="en">{t("voice.agents.languages.en", "English")}</SelectItem>
                  <SelectItem value="auto">
                    {t("voice.agents.languages.auto", "Auto-detect")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            {language !== "en" && (
              <div className="space-y-1.5">
                <Label htmlFor="shop-dialect">{t("voice.agents.dialect", "Dialect")}</Label>
                <Select
                  value={dialect ?? "gulf"}
                  disabled={disabled}
                  onValueChange={(v) => setDialect(v as VoiceDialect)}
                >
                  <SelectTrigger id="shop-dialect">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DIALECTS.map((d) => (
                      <SelectItem key={d.value} value={d.value}>
                        {t(d.labelKey, d.fallback)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label>{t("voice.agents.voice", "Voice")}</Label>
            {voices.length === 0 ? (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-amber-600 dark:text-amber-400">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>
                    {t(
                      "voice.shop.settings.voicesUnavailable",
                      "Voices are temporarily unavailable",
                    )}
                  </span>
                </div>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  {t(
                    "voice.shop.settings.voicesUnavailableDesc",
                    "The backend voice service is currently unreachable on dev. Available voices will load automatically once the voice service is connected.",
                  )}
                </p>
              </div>
            ) : (
              <VoicePicker
                voices={voices}
                value={voiceId}
                onChange={setVoiceId}
                language={language}
                dialect={dialect}
                disabled={disabled}
              />
            )}
            {submitted && voiceError && voices.length > 0 && (
              <p className="text-[11px] text-destructive">
                {t("voice.shop.settings.voiceRequired", "Pick a voice.")}
              </p>
            )}
          </div>

          {language === "auto" && (
            <div className="space-y-2">
              <Label>{t("voice.agents.voiceEn", "English voice (for English callers)")}</Label>
              <VoicePicker
                voices={voices.filter((v) => v.language === "en")}
                value={voiceIdEn}
                onChange={setVoiceIdEn}
                language="en"
                dialect={null}
                disabled={disabled}
              />
            </div>
          )}

          <div className="space-y-2 pt-2 border-t border-border">
            <div className="flex items-center justify-between text-sm">
              <Label htmlFor="shop-max-call">
                {t("voice.agents.maxCall", "Max call duration")}
              </Label>
              <span className="font-semibold text-primary tabular-nums">
                {Math.floor(maxCall / 60)}:{String(maxCall % 60).padStart(2, "0")}
              </span>
            </div>
            <Slider
              id="shop-max-call"
              min={MIN_CALL_SECONDS}
              max={limit}
              step={30}
              value={[maxCall]}
              disabled={disabled || limit <= MIN_CALL_SECONDS}
              onValueChange={([v]) => setMaxCall(v)}
            />
          </div>
        </div>
      </div>

      {/* Conversation */}
      <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <h3 className="font-semibold text-sm text-foreground">
            {t("voice.shop.settings.conversation", "Conversation")}
          </h3>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="shop-greeting">{t("voice.agents.greeting", "Greeting")}</Label>
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {greeting.length}/{GREETING_MAX}
            </span>
          </div>
          <Textarea
            id="shop-greeting"
            rows={2}
            value={greeting}
            maxLength={GREETING_MAX}
            disabled={disabled}
            dir="auto"
            placeholder={t(
              "voice.shop.settings.greetingPlaceholder",
              "e.g. Hi! What would you like to order today?",
            )}
            onChange={(e) => setGreeting(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="shop-instructions">
              {t("voice.shop.settings.instructions", "Extra instructions (optional)")}
            </Label>
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {instructions.length}/{INSTRUCTIONS_MAX}
            </span>
          </div>
          <Textarea
            id="shop-instructions"
            rows={5}
            value={instructions}
            maxLength={INSTRUCTIONS_MAX}
            disabled={disabled}
            dir="auto"
            className="text-xs sm:text-sm leading-relaxed"
            placeholder={t(
              "voice.shop.settings.instructionsPlaceholder",
              "Tone, upsell rules, delivery notes… The catalog is added automatically.",
            )}
            onChange={(e) => setInstructions(e.target.value)}
          />
        </div>
      </div>

      {canManage && (
        <div className="sticky bottom-0 z-10 -mx-1 flex items-center justify-end gap-3 border-t border-border bg-background/90 px-1 py-3 backdrop-blur">
          {mode === "edit" && (
            <span className="text-xs text-muted-foreground">
              {pendingChanges > 0
                ? t("voice.shop.settings.unsaved", "{{count}} unsaved change(s)", {
                    count: pendingChanges,
                  })
                : t("voice.shop.settings.liveHint", "Saved changes are live on the next call.")}
            </span>
          )}
          <Button
            type="submit"
            disabled={
              isPending ||
              (mode === "edit" && pendingChanges === 0) ||
              (mode === "create" && voices.length === 0)
            }
            className="gap-2"
          >
            {isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {voices.length === 0 && mode === "create"
              ? t("voice.shop.settings.waitingForVoices", "Voice service unavailable")
              : mode === "create"
                ? t("voice.shop.settings.create", "Create Shop Advisor")
                : t("common.save", "Save")}
          </Button>
        </div>
      )}
    </form>
  );
}
