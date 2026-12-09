"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Phone, Globe, Smartphone, Radio, Headphones, UserCheck, Hand } from "lucide-react";
import { Card } from "@ahmedashrafgaber2018/ui";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import { formatCallDuration } from "@/lib/voice/format";
import type { LiveCallStartedEvent, VoiceAgentState } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface LiveCallCardProps {
  call: LiveCallStartedEvent;
  isSelected: boolean;
  agentState?: VoiceAgentState;
  /** The caller asked for a person and the AI is holding (`state: handoff_requested`). */
  waitingForHuman?: boolean;
  /** A supervisor is in the room / holds the call (`state: handoff`). */
  supervisorPresent?: boolean;
  onSelect: () => void;
  onListen: () => void;
  onTakeover: () => void;
}

export const LiveCallCard = React.memo(function LiveCallCard({
  call,
  isSelected,
  agentState,
  waitingForHuman = false,
  supervisorPresent = false,
  onSelect,
  onListen,
  onTakeover,
}: LiveCallCardProps) {
  const { t } = useTranslation();
  const [elapsed, setElapsed] = React.useState(0);

  React.useEffect(() => {
    const started = new Date(call.started_at).getTime();
    const update = () => {
      const diff = Math.max(0, Math.floor((Date.now() - started) / 1000));
      setElapsed(diff);
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [call.started_at]);

  const sourceIcons: Record<string, React.ElementType> = {
    phone: Phone,
    widget: Globe,
    web: Globe,
    test: Radio,
    outbound: Smartphone,
    sdk: Smartphone,
  };
  const SourceIconComponent = sourceIcons[call.source] || Phone;

  return (
    <Card
      // Keyboard users select through the Listen / Take over buttons (both select the call),
      // so the card itself stays a mouse shortcut and avoids nested interactive roles.
      aria-current={isSelected ? "true" : undefined}
      onClick={onSelect}
      className={cn(
        "p-4 cursor-pointer transition-all duration-200 border",
        isSelected
          ? "border-primary bg-primary/5 shadow-md ring-1 ring-primary/30"
          : "border-border/60 hover:border-primary/40 hover:bg-muted/30",
        waitingForHuman && !isSelected && "border-status-warning/50",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative flex items-center justify-center w-8 h-8 shrink-0 rounded-full bg-primary/10 text-primary">
            <SourceIconComponent className="w-4 h-4" />
            <span className="absolute -top-0.5 -end-0.5 w-2.5 h-2.5 rounded-full bg-status-success animate-ping" />
            <span className="absolute -top-0.5 -end-0.5 w-2.5 h-2.5 rounded-full bg-status-success" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-sm text-foreground truncate">
                {call.agent_name || t("voice.agents.defaultTitle", "Customer Assistant")}
              </span>
              <Badge
                variant="outline"
                className="text-[10px] uppercase font-bold border-status-success/30 text-status-success"
              >
                {t("voice.live.active", "Live")}
              </Badge>
              {agentState && (
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px] uppercase font-bold",
                    agentState === "speaking" &&
                      "border-status-success/30 bg-status-success/10 text-status-success animate-pulse",
                    agentState === "thinking" &&
                      "border-status-warning/30 bg-status-warning/10 text-status-warning",
                    agentState === "listening" &&
                      "border-status-info/30 bg-status-info/10 text-status-info",
                  )}
                >
                  {agentState === "speaking"
                    ? t("voice.live.speaking", "Speaking")
                    : agentState === "thinking"
                      ? t("voice.live.thinking", "Thinking")
                      : t("voice.live.listening", "Listening")}
                </Badge>
              )}
              {waitingForHuman && (
                <Badge
                  variant="outline"
                  className="text-[10px] uppercase font-bold gap-1 border-status-warning/40 bg-status-warning/10 text-status-warning animate-pulse"
                >
                  <Hand className="w-3 h-3" />
                  {t("voice.live.waitingForHuman", "Waiting for a human")}
                </Badge>
              )}
              {supervisorPresent && (
                <Badge
                  variant="outline"
                  className="text-[10px] uppercase font-bold gap-1 border-status-info/40 bg-status-info/10 text-status-info"
                >
                  <UserCheck className="w-3 h-3" />
                  {t("voice.live.supervisorOnCall", "Supervisor on the call")}
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 truncate">
              {call.caller_number && (
                <span className="font-mono me-1" dir="ltr">
                  {call.caller_number} •
                </span>
              )}
              <span className="font-mono" dir="ltr">
                {call.call_id.slice(0, 10)}…
              </span>{" "}
              • {t(`voice.calls.source.${call.source}`, call.source)}
            </p>
          </div>
        </div>

        <div className="text-end shrink-0">
          <span className="text-sm font-mono font-bold text-foreground tabular-nums" dir="ltr">
            {formatCallDuration(elapsed)}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 mt-3 pt-3 border-t border-border/40">
        <Button
          size="sm"
          variant="outline"
          className="h-7 text-xs gap-1.5"
          onClick={(e) => {
            e.stopPropagation();
            onListen();
          }}
        >
          <Headphones className="w-3 h-3 text-muted-foreground" />
          <span>{t("voice.live.listen", "Listen")}</span>
        </Button>
        <Button
          size="sm"
          className="h-7 text-xs gap-1.5"
          onClick={(e) => {
            e.stopPropagation();
            onTakeover();
          }}
        >
          <UserCheck className="w-3 h-3" />
          <span>{t("voice.live.takeover", "Take over")}</span>
        </Button>
      </div>
    </Card>
  );
});
