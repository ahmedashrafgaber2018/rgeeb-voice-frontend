"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Phone, Check, Loader2, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ahmedashrafgaber2018/ui";
import { Button } from "@ahmedashrafgaber2018/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ahmedashrafgaber2018/ui";
import { formatPhoneNumber } from "@/lib/voice/format";
import { useAvailableVoiceNumbers } from "@/services/voice/queries";
import { voiceErrorMessage } from "@/services/voiceService";
import type { VoiceAgent } from "@/types/voice";
import { toast } from "sonner";
import { openPaymentLink } from "@/views/subscription/helpers";

export interface BuyNumberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agents: VoiceAgent[];
  onNumberPurchased: (payload: {
    e164: string;
    agent_id?: string;
  }) => Promise<{ payment_url?: string } | void>;
}

export function BuyNumberDialog({
  open,
  onOpenChange,
  agents,
  onNumberPurchased,
}: BuyNumberDialogProps) {
  const { t } = useTranslation();
  const { data: availableNumbers = [], isLoading: isLoadingNumbers } = useAvailableVoiceNumbers(
    "SA",
    { enabled: open },
  );

  const [selectedE164, setSelectedE164] = React.useState<string>("");
  const [selectedAgentId, setSelectedAgentId] = React.useState<string>("unassigned");
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (availableNumbers.length > 0 && !selectedE164) {
      setSelectedE164(availableNumbers[0].e164);
    }
  }, [availableNumbers, selectedE164]);

  const handleConfirm = async () => {
    if (!selectedE164) return;
    try {
      setIsSubmitting(true);
      const res = await onNumberPurchased({
        e164: selectedE164,
        agent_id: selectedAgentId === "unassigned" ? undefined : selectedAgentId,
      });
      if (res && res.payment_url) {
        openPaymentLink(res.payment_url, t);
      } else {
        toast.success(
          t("voice.numbers.purchasedSuccess", "Phone number provisioned successfully!"),
        );
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(voiceErrorMessage(err, (k, d) => t(k, d)));
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedNumberObj = availableNumbers.find((n) => n.e164 === selectedE164);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto sm:rounded-2xl dark:border-border/70 dark:bg-card">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Phone className="w-5 h-5 text-primary" />
            <span>{t("voice.numbers.get", "Get a Saudi Phone Number")}</span>
          </DialogTitle>
          <DialogDescription>
            {t(
              "voice.numbers.dialogSubtitle",
              "Select an official Saudi telecom number to connect directly to your Voice AI Agent.",
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Country Info */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border/50 text-xs">
            <span className="text-muted-foreground">{t("voice.numbers.country", "Country")}</span>
            <span className="font-semibold text-foreground flex items-center gap-1.5">
              <span>🇸🇦</span>
              <span>{t("voice.numbers.saudiArabia", "Saudi Arabia (+966)")}</span>
            </span>
          </div>

          {/* Numbers list */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {t("voice.numbers.available", "Available Numbers")}
            </label>
            {isLoadingNumbers ? (
              <div className="flex items-center justify-center p-6 border rounded-xl border-dashed text-xs text-muted-foreground gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t("common.loading", "Loading available numbers...")}</span>
              </div>
            ) : availableNumbers.length === 0 ? (
              <div className="p-4 border rounded-xl border-dashed text-center text-xs text-muted-foreground">
                {t(
                  "voice.numbers.noneAvailable",
                  "No numbers available at the moment. Please contact support.",
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pe-1">
                {availableNumbers.map((num) => {
                  const isSelected = num.e164 === selectedE164;
                  return (
                    <div
                      key={num.e164}
                      onClick={() => setSelectedE164(num.e164)}
                      className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all text-xs ${
                        isSelected
                          ? "border-primary bg-primary/5 font-semibold text-foreground ring-1 ring-primary/30"
                          : "border-border/60 hover:border-primary/40 hover:bg-muted/30 text-muted-foreground"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            isSelected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-muted-foreground/40"
                          }`}
                        >
                          {isSelected && <Check className="w-2.5 h-2.5" />}
                        </div>
                        <span className="font-mono text-sm dir-ltr">
                          {formatPhoneNumber(num.e164)}
                        </span>
                      </div>
                      <span className="font-medium">
                        {num.monthly_price} {t("common.sarPerMonth", "SAR/mo")}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Agent Assignment */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {t("voice.numbers.assignAgent", "Assign Initial Agent")}
            </label>
            <Select value={selectedAgentId} onValueChange={setSelectedAgentId}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder={t("voice.numbers.assignAgent", "Assign an agent")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="unassigned" className="text-xs">
                  {t("voice.numbers.unassigned", "— Unassigned —")}
                </SelectItem>
                {agents.map((agent) => (
                  <SelectItem key={agent.agent_id} value={agent.agent_id} className="text-xs">
                    {agent.name} {agent.is_default && `(${t("common.default", "Default")})`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Pricing summary */}
          {selectedNumberObj && (
            <div className="flex items-center justify-between p-3 rounded-xl bg-primary/5 border border-primary/20 text-xs">
              <span className="text-muted-foreground flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                <span>{t("voice.numbers.monthlyRecurring", "Monthly subscription")}</span>
              </span>
              <span className="font-bold text-foreground">
                {selectedNumberObj.monthly_price} {t("common.sarPerMonth", "SAR/mo")}
              </span>
            </div>
          )}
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
            onClick={handleConfirm}
            disabled={!selectedE164 || isSubmitting}
            className="gap-1.5 w-full sm:w-auto"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{t("voice.numbers.provisioning", "Provisioning...")}</span>
              </>
            ) : (
              <span>{t("voice.numbers.confirmBuy", "Confirm & Provision")}</span>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
