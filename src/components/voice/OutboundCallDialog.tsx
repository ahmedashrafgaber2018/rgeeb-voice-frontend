"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { PhoneCall, Loader2, Sparkles, AlertTriangle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ahmedashrafgaber2018/ui";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Input } from "@ahmedashrafgaber2018/ui";
import { Label } from "@ahmedashrafgaber2018/ui";
import { Textarea } from "@ahmedashrafgaber2018/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ahmedashrafgaber2018/ui";
import { useVoiceAgents, useVoiceMutations } from "@/services/voice/queries";
import { voiceErrorMessage } from "@/services/voiceService";
import { ApiError } from "@/lib/api";
import { voiceOutboundPrefixes } from "@/lib/voice/featureFlags";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

/** E.164: `+` then 8–15 digits. */
export const E164_RE = /^\+[1-9]\d{7,14}$/;
/** `context` is at most 4,000 characters once serialized (VOICE_PHASE2_MOBILE_HANDOFF §7). */
export const OUTBOUND_CONTEXT_MAX_CHARS = 4000;

/**
 * Turns what a user types into E.164 using the first allowed prefix as the default country:
 * `00…` → `+…`; a bare local number (`05XXXXXXXX` / `5XXXXXXXX`) gets the default prefix.
 */
export function normalizeOutboundNumber(raw: string, defaultPrefix: string): string {
  const cleaned = raw
    .trim()
    .replace(/[\s\-().]/g, "")
    .replace(/^00/, "+");
  if (cleaned.startsWith("+")) return cleaned;
  if (cleaned.startsWith("0")) return `${defaultPrefix}${cleaned.slice(1)}`;
  return `${defaultPrefix}${cleaned}`;
}

type Translate = (
  key: string,
  options: Record<string, unknown> & { defaultValue: string },
) => string;

const ERROR_COPY: Array<
  [test: (status: number, msg: string) => boolean, key: string, fallback: string]
> = [
  [(s) => s === 404, "agentNotFound", "The selected agent was not found or is inactive."],
  [(s) => s === 403, "forbidden", "You need the voice.manage permission to place calls."],
  [
    (s, m) => s === 400 && m.includes("past_due"),
    "pastDue",
    "Payment is overdue — renew your plan to place calls.",
  ],
  [(s, m) => s === 400 && m.includes("suspended"), "suspended", "The Voice service is suspended."],
  [
    (s, m) => s === 400 && m.includes("quota_exceeded"),
    "quotaExceeded",
    "No minutes left this period. Upgrade or wait for the renewal.",
  ],
  [
    (s, m) => s === 400 && m.includes("voice_phone_number_required"),
    "numberRequired",
    "No outbound-capable phone number is assigned to your account yet.",
  ],
  [
    (s, m) => s === 400 && m.includes("voice_service_unavailable"),
    "serviceUnavailable",
    "The Voice service is temporarily unavailable. Try again shortly.",
  ],
  [
    (s, m) => s === 400 && (m.includes("to_e164") || m.includes("prefix")),
    "prefix",
    "The destination must start with an allowed country prefix.",
  ],
];

/** Own copy for the backend's documented outbound errors (§7); never parses beyond display. */
export function outboundErrorMessage(err: unknown, t: Translate): string {
  const tr = (key: string, fallback: string, vars: Record<string, unknown> = {}) =>
    t(`voice.outbound.errors.${key}`, { ...vars, defaultValue: fallback });
  if (err instanceof ApiError) {
    const body = err.body as { message?: unknown; retry_after?: unknown } | undefined;
    const msg = String(body?.message ?? err.message ?? "").toLowerCase();
    if (err.status === 429) {
      const retry = Number(body?.retry_after);
      if (Number.isFinite(retry) && retry > 0) {
        const minutes = Math.max(1, Math.ceil(retry / 60));
        return tr(
          "rateLimitedRetry",
          `Hourly outbound limit reached. Try again in about ${minutes} minutes.`,
          { minutes },
        );
      }
      return tr("rateLimited", "Hourly outbound limit reached. Try again later.");
    }
    for (const [test, key, fallback] of ERROR_COPY) {
      if (test(err.status, msg)) return tr(key, fallback);
    }
  }
  return voiceErrorMessage(err, (k, d) => t(k, { defaultValue: d }));
}

export interface OutboundCallDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultPhone?: string;
  defaultContext?: string;
}

export function OutboundCallDialog({
  open,
  onOpenChange,
  defaultPhone = "",
  defaultContext = "",
}: OutboundCallDialogProps) {
  const { t } = useTranslation();
  const router = useRouter();

  const { data: agentsData } = useVoiceAgents({ enabled: open });
  const { outboundCall } = useVoiceMutations();

  const agents = agentsData?.agents || [];
  const defaultAgent = agents.find((a) => a.is_default) || agents[0];
  const allowedPrefixes = React.useMemo(() => voiceOutboundPrefixes(), []);

  const [agentId, setAgentId] = React.useState<string>("");
  const [phone, setPhone] = React.useState<string>(defaultPhone);
  const [context, setContext] = React.useState<string>(defaultContext);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (defaultAgent && !agentId) {
      setAgentId(defaultAgent.agent_id);
    }
  }, [defaultAgent, agentId]);

  React.useEffect(() => {
    if (defaultPhone) setPhone(defaultPhone);
    if (defaultContext) setContext(defaultContext);
  }, [defaultPhone, defaultContext]);

  const handleCallNow = async () => {
    if (!phone.trim()) {
      toast.error(t("voice.outbound.phoneRequired", "Target phone number is required."));
      return;
    }
    if (!agentId) {
      toast.error(t("voice.outbound.agentRequired", "Please select an AI agent."));
      return;
    }

    const normalizedPhone = normalizeOutboundNumber(phone, allowedPrefixes[0]);
    const prefixOk = allowedPrefixes.some((p) => normalizedPhone.startsWith(p));
    if (!E164_RE.test(normalizedPhone) || !prefixOk) {
      toast.error(
        t("voice.outbound.prefixError", {
          prefixes: allowedPrefixes.join(", "),
          defaultValue: `Destination must be an E.164 number starting with an allowed country prefix (${allowedPrefixes.join(", ")})`,
        }),
      );
      return;
    }

    const contextPayload = context.trim() ? { reason: context.trim() } : {};
    if (JSON.stringify(contextPayload).length > OUTBOUND_CONTEXT_MAX_CHARS) {
      toast.error(
        t("voice.outbound.contextTooLong", {
          max: OUTBOUND_CONTEXT_MAX_CHARS,
          defaultValue: `The briefing is too long (max ${OUTBOUND_CONTEXT_MAX_CHARS} characters).`,
        }),
      );
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await outboundCall.mutateAsync({
        agent_id: agentId,
        to_e164: normalizedPhone,
        context: contextPayload,
      });
      // The destination number is never echoed back (not in the toast, not in the URL).
      // A `placed` call has no call row yet (it is written at calls/ended), so the only place to
      // follow it is the live monitor; the call page is offered only once it was answered.
      if (res?.status === "failed") {
        toast.error(
          t("voice.outbound.failedImmediately", "The call could not be placed. Please try again."),
        );
      } else if (res?.status === "answered") {
        toast.success(t("voice.outbound.answered", "The call was answered."), {
          action: res.call_id
            ? {
                label: t("voice.outbound.openCall", "Open call"),
                onClick: () => router.push(`/dashboard/calls/${res.call_id}`),
              }
            : undefined,
        });
      } else {
        toast.success(t("voice.outbound.started", "The call is being placed."), {
          action: {
            label: t("voice.outbound.openLive", "Live monitor"),
            onClick: () => router.push("/dashboard/live"),
          },
        });
      }
      setPhone("");
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error(outboundErrorMessage(err, t));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto sm:rounded-2xl dark:border-border/70 dark:bg-card">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PhoneCall className="w-5 h-5 text-primary" />
            <span>{t("voice.outbound.title", "Call Manager via AI Voice Agent")}</span>
          </DialogTitle>
          <DialogDescription>
            {t(
              "voice.outbound.subtitle",
              "The AI Agent will place an immediate outbound phone call and deliver this alert summary with interactive questions.",
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Agent selection */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">
              {t("voice.outbound.agent", "Select Voice Agent")}
            </Label>
            <Select value={agentId} onValueChange={setAgentId}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder={t("voice.outbound.selectAgent", "Choose an agent")} />
              </SelectTrigger>
              <SelectContent>
                {agents.map((agent) => (
                  <SelectItem key={agent.agent_id} value={agent.agent_id} className="text-xs">
                    {agent.name} {agent.is_default && `(${t("common.default", "Default")})`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Destination Phone */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">
              {t("voice.outbound.phone", "Destination Phone Number (E.164)")}
            </Label>
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={`${allowedPrefixes[0]}5XXXXXXXX`}
              type="tel"
              inputMode="tel"
              autoComplete="off"
              dir="ltr"
              className="h-9 text-xs font-mono"
            />
            <p className="text-[10px] text-muted-foreground">
              {t("voice.outbound.phoneHintPrefixes", {
                prefixes: allowedPrefixes.join(", "),
                defaultValue: `Allowed country prefixes: ${allowedPrefixes.join(", ")}. The destination is kept private and never shown again.`,
              })}
            </p>
          </div>

          {/* Alert Context */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">
              {t("voice.outbound.context", "Call Briefing Context")}
            </Label>
            <Textarea
              value={context}
              onChange={(e) => setContext(e.target.value)}
              rows={3}
              placeholder={t(
                "voice.outbound.contextPlaceholder",
                "Provide alert details, camera location, or security notes...",
              )}
              className="text-xs leading-relaxed"
            />
            <p className="text-[10px] text-muted-foreground flex items-center justify-between gap-2">
              <span>
                {t(
                  "voice.outbound.contextHint",
                  "The agent reads this briefing and answers questions based on knowledge base documents.",
                )}
              </span>
              <span
                className={
                  context.trim().length > OUTBOUND_CONTEXT_MAX_CHARS - 20
                    ? "text-destructive font-semibold tabular-nums"
                    : "tabular-nums"
                }
                aria-live="polite"
              >
                {context.trim().length}/{OUTBOUND_CONTEXT_MAX_CHARS - 20}
              </span>
            </p>
          </div>
        </div>

        <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className="w-full sm:w-auto dark:border-border/70"
          >
            {t("common.cancel", "Cancel")}
          </Button>
          <Button
            size="sm"
            onClick={handleCallNow}
            disabled={!phone || !agentId || isSubmitting}
            className="gap-1.5 w-full sm:w-auto"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{t("voice.outbound.calling", "Calling...")}</span>
              </>
            ) : (
              <>
                <PhoneCall className="w-3.5 h-3.5" />
                <span>{t("voice.outbound.call", "Place Call Now")}</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
