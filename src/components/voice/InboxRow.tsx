"use client";

import * as React from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flame,
  ListChecks,
  Phone,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import { Checkbox } from "@ahmedashrafgaber2018/ui";
import { Avatar, AvatarFallback } from "@ahmedashrafgaber2018/ui";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@ahmedashrafgaber2018/ui";
import { SentimentChip } from "@/components/voice/SentimentChip";
import { formatCallDuration, formatDateTime } from "@/lib/voice/format";
import { formatRelativeAge, inboxPriority, initialsOf, isOverdue } from "@/lib/voice/inbox";
import { AssigneeSelect, assigneeName } from "@/components/voice/AssigneeSelect";
import type { VoiceAssignee, VoiceCallRow } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface InboxRowProps {
  call: VoiceCallRow;
  isSelected: boolean;
  onToggleSelect: () => void;
  onMarkHandled: (handled: boolean) => Promise<void>;
  disabled?: boolean;
  /** Dashboard users; when given with `onAssign` the row shows an assignee picker. */
  assignees?: VoiceAssignee[];
  onAssign?: (assigneeId: number | null) => Promise<void>;
  /** The team-member list could not be loaded: show a note instead of an empty picker. */
  assigneesUnavailable?: boolean;
  /** Open the quick-view drawer for this call (when omitted, the row links to the call page). */
  onOpen?: () => void;
  /** Keyboard focus highlight (j / k navigation). */
  isFocused?: boolean;
}

export const InboxRow = React.memo(function InboxRow({
  call,
  isSelected,
  onToggleSelect,
  onMarkHandled,
  disabled = false,
  assignees,
  onAssign,
  assigneesUnavailable = false,
  onOpen,
  isFocused = false,
}: InboxRowProps) {
  const { t, i18n } = useTranslation();
  const [isUpdating, setIsUpdating] = React.useState(false);
  const [isAssigning, setIsAssigning] = React.useState(false);
  const assignee = assigneeName(call.assignee_id, assignees ?? []);
  const rowRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (isFocused) rowRef.current?.scrollIntoView({ block: "nearest" });
  }, [isFocused]);

  const handleAssign = async (assigneeId: number | null) => {
    if (!onAssign) return;
    try {
      setIsAssigning(true);
      await onAssign(assigneeId);
    } finally {
      setIsAssigning(false);
    }
  };

  const isHandled = !!call.handled_at;
  const priority = inboxPriority(call);
  const overdue = isOverdue(call);

  const handleToggleHandled = async () => {
    try {
      setIsUpdating(true);
      await onMarkHandled(!isHandled);
    } finally {
      setIsUpdating(false);
    }
  };

  const actionItemsCount = call.action_items?.length || 0;
  const fullDate = formatDateTime(call.started_at, i18n.language);
  const callHref = `/dashboard/calls/${call.id}`;

  const handleOpenKey = (e: React.KeyboardEvent) => {
    if (!onOpen) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onOpen();
    }
  };

  return (
    <div
      ref={rowRef}
      data-testid="inbox-row"
      data-priority={priority}
      className={cn(
        "group relative overflow-hidden rounded-xl border bg-card p-4 ps-5 transition-all duration-150",
        "flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between",
        isSelected
          ? "border-primary/60 bg-primary/5 ring-1 ring-primary/30"
          : "border-border/70 hover:border-primary/30 hover:shadow-sm",
        isFocused && !isSelected && "ring-2 ring-primary/40",
        isHandled && "opacity-80",
      )}
    >
      {/* Priority accent bar */}
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-y-0 start-0 w-1",
          !isHandled && priority === "urgent" && "bg-destructive",
          !isHandled && priority === "high" && "bg-primary",
          (isHandled || priority === "normal") && "bg-transparent",
        )}
      />

      <div className="flex min-w-0 flex-1 items-start gap-3.5">
        <Checkbox
          checked={isSelected}
          onCheckedChange={onToggleSelect}
          className="mt-0.5"
          aria-label={t("common.select", "Select")}
        />

        <div
          className={cn("min-w-0 flex-1 space-y-1.5", onOpen && "cursor-pointer")}
          role={onOpen ? "button" : undefined}
          tabIndex={onOpen ? 0 : undefined}
          onClick={onOpen}
          onKeyDown={handleOpenKey}
          aria-label={onOpen ? t("voice.inbox.quickView", "Quick view") : undefined}
        >
          {/* Meta line */}
          <div className="flex flex-wrap items-center gap-1.5">
            {!isHandled && priority === "urgent" && (
              <Badge className="gap-1 border-transparent bg-destructive/10 text-[10px] font-semibold text-destructive">
                <Flame className="h-3 w-3" />
                {t("voice.inbox.priority.urgent", "Urgent")}
              </Badge>
            )}
            {!isHandled && priority === "high" && (
              <Badge className="gap-1 border-transparent bg-primary/10 text-[10px] font-semibold text-primary">
                <AlertTriangle className="h-3 w-3" />
                {t("voice.inbox.priority.high", "High")}
              </Badge>
            )}
            <span
              className={cn(
                "inline-flex items-center gap-1 text-xs font-semibold",
                overdue ? "text-destructive" : "text-foreground",
              )}
              title={fullDate}
            >
              <Clock className="h-3 w-3 opacity-70" />
              {formatRelativeAge(call.started_at, i18n.language)}
            </span>
            {call.agent_name && (
              <Badge variant="outline" className="text-[10px] font-medium">
                {call.agent_name}
              </Badge>
            )}
            {call.intent && (
              <Badge variant="secondary" className="text-[10px] font-medium">
                {call.intent}
              </Badge>
            )}
            <SentimentChip value={call.sentiment} className="px-2 py-0 text-[10px]" />
            {actionItemsCount > 0 && (
              <Badge
                variant="outline"
                className="gap-1 border-primary/30 bg-primary/5 text-[10px] text-primary"
              >
                <ListChecks className="h-3 w-3" />
                <span>
                  {actionItemsCount} {t("voice.inbox.actionItems", "action items")}
                </span>
              </Badge>
            )}
          </div>

          {/* Summary (or a useful fallback when the AI summary is missing) */}
          {call.summary ? (
            <p className="line-clamp-2 text-sm leading-relaxed text-foreground/90">
              {call.summary}
            </p>
          ) : (
            <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 opacity-70" />
              {t(
                "voice.inbox.summaryPending",
                "AI summary not available yet — open the call to review the transcript.",
              )}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
            {call.caller_ref && (
              <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                <Phone className="h-3 w-3 opacity-60" />
                <span>{call.caller_ref}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1" dir="ltr">
              <Clock className="h-3 w-3 opacity-60" />
              {formatCallDuration(call.seconds)}
            </span>
            <span>{fullDate}</span>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 self-end lg:self-center">
        {assignee && (
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 py-0.5 pe-2.5 ps-0.5 text-[11px] font-medium text-foreground"
            data-testid="inbox-assignee"
          >
            <Avatar className="h-5 w-5">
              <AvatarFallback className="bg-primary/15 text-[9px] font-bold text-primary">
                {initialsOf(assignee)}
              </AvatarFallback>
            </Avatar>
            <span className="max-w-[120px] truncate">{assignee}</span>
          </span>
        )}
        {assignees && onAssign && (
          <AssigneeSelect
            value={call.assignee_id}
            assignees={assignees}
            onChange={handleAssign}
            disabled={disabled}
            isPending={isAssigning}
            unavailable={assigneesUnavailable}
            compact
          />
        )}

        <TooltipProvider delayDuration={300}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                asChild
                className="h-8 w-8 text-muted-foreground hover:text-foreground"
              >
                <Link href={callHref} aria-label={t("voice.inbox.openCall", "Open call")}>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t("voice.inbox.openCall", "Open call")}</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <Button
          size="sm"
          variant="outline"
          className={cn(
            "h-8 gap-1.5 text-xs",
            !isHandled && "border-primary/40 text-primary hover:bg-primary/10 hover:text-primary",
          )}
          onClick={handleToggleHandled}
          disabled={disabled || isUpdating}
          aria-label={
            isHandled
              ? t("voice.inbox.markOpen", "Reopen")
              : t("voice.inbox.markHandled", "Mark handled")
          }
        >
          {isHandled ? (
            <>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t("voice.inbox.markOpen", "Reopen")}</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{t("voice.inbox.markHandled", "Mark handled")}</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
});
