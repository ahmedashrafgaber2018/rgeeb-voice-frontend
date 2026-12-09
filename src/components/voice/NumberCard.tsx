"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Phone, User, Trash2, CheckCircle2, Clock } from "lucide-react";
import { Card } from "@ahmedashrafgaber2018/ui";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ahmedashrafgaber2018/ui";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@ahmedashrafgaber2018/ui";
import { formatPhoneNumber } from "@/lib/voice/format";
import type { VoiceNumber, VoiceAgent } from "@/types/voice";

export interface NumberCardProps {
  number: VoiceNumber;
  agents: VoiceAgent[];
  onAssignAgent: (agentId: string | null) => Promise<void>;
  /** Omitted when the carrier release API is not enabled (NEXT_PUBLIC_FEATURE_VOICE_NUMBERS_BUY). */
  onRelease?: () => Promise<void>;
  disabled?: boolean;
}

export function NumberCard({
  number,
  agents,
  onAssignAgent,
  onRelease,
  disabled = false,
}: NumberCardProps) {
  const { t } = useTranslation();
  const [isUpdating, setIsUpdating] = React.useState(false);
  const [isReleasing, setIsReleasing] = React.useState(false);

  const handleAgentChange = async (val: string) => {
    try {
      setIsUpdating(true);
      await onAssignAgent(val === "unassigned" ? null : val);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleReleaseConfirm = async () => {
    if (!onRelease) return;
    try {
      setIsReleasing(true);
      await onRelease();
    } finally {
      setIsReleasing(false);
    }
  };

  const statusConfig = {
    active: {
      badge: "border-status-success/30 text-status-success bg-status-success/10",
      label: t("voice.numbers.active", "Active"),
      icon: CheckCircle2,
    },
    pending: {
      badge: "border-status-warning/30 text-status-warning bg-status-warning/10",
      label: t("voice.numbers.pending", "Pending"),
      icon: Clock,
    },
    released: {
      badge: "border-muted-foreground/30 text-muted-foreground bg-muted",
      label: t("voice.numbers.released", "Released"),
      icon: Clock,
    },
  }[number.status] || {
    badge: "border-muted-foreground/30 text-muted-foreground",
    label: number.status,
    icon: Clock,
  };
  const StatusIcon = statusConfig.icon;

  return (
    <Card className="p-5 border-border/60 hover:border-border transition-all space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Phone className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-base font-bold text-foreground dir-ltr">
                {formatPhoneNumber(number.e164)}
              </span>
              <Badge
                variant="outline"
                className={`text-[10px] font-semibold ${statusConfig.badge}`}
              >
                <StatusIcon className="w-3 h-3 me-1" />
                {statusConfig.label}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {number.country === "SA" ? "🇸🇦 Saudi Arabia (DID / Mobile)" : number.country}
            </p>
          </div>
        </div>

        <div className="text-end">
          <span className="text-sm font-semibold text-foreground">
            {number.monthly_price} {t("common.sarPerMonth", "SAR/mo")}
          </span>
        </div>
      </div>

      <div className="pt-2 border-t border-border/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Agent Assignment Dropdown */}
        <div className="flex items-center gap-2 flex-1 max-w-xs">
          <User className="w-4 h-4 text-muted-foreground shrink-0" />
          <Select
            value={number.agent_id || "unassigned"}
            onValueChange={handleAgentChange}
            disabled={disabled || isUpdating || number.status !== "active"}
          >
            <SelectTrigger className="h-8 text-xs">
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

        {/* Release Button with Confirmation — only when the carrier release API is enabled */}
        {onRelease && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive gap-1.5"
                disabled={disabled || isReleasing}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t("voice.numbers.release", "Release")}</span>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {t("voice.numbers.releaseConfirmTitle", "Release phone number?")}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {t(
                    "voice.numbers.releaseConfirm",
                    "Are you sure you want to release this number? Incoming calls will stop immediately, and the number will return to the pool.",
                  )}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("common.cancel", "Cancel")}</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleReleaseConfirm}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  {t("voice.numbers.releaseAction", "Yes, release number")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </Card>
  );
}
