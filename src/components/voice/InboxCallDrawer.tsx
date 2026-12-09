"use client";

import * as React from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Clock, ExternalLink, Loader2, Phone, RotateCcw } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@ahmedashrafgaber2018/ui";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import { Skeleton } from "@ahmedashrafgaber2018/ui";
import { SentimentChip } from "@/components/voice/SentimentChip";
import { CallSummaryCard } from "@/components/voice/CallSummaryCard";
import { TranscriptTimeline } from "@/components/voice/TranscriptTimeline";
import { AssigneeSelect } from "@/components/voice/AssigneeSelect";
import { useVoiceCall } from "@/services/voice/queries";
import { formatCallDuration, formatDateTime } from "@/lib/voice/format";
import type { VoiceAssignee, VoiceCallRow } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface InboxCallDrawerProps {
  /** The row being previewed; `null` closes the drawer. */
  call: VoiceCallRow | null;
  onOpenChange: (open: boolean) => void;
  canManage: boolean;
  onMarkHandled: (call: VoiceCallRow, handled: boolean) => Promise<void>;
  assignees?: VoiceAssignee[];
  assigneesUnavailable?: boolean;
  onAssign?: (call: VoiceCallRow, assigneeId: number | null) => Promise<void>;
}

/** Quick-view side panel: summary, transcript and actions without leaving the inbox. */
export function InboxCallDrawer({
  call,
  onOpenChange,
  canManage,
  onMarkHandled,
  assignees,
  assigneesUnavailable = false,
  onAssign,
}: InboxCallDrawerProps) {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language?.startsWith("ar");
  const { data: detail, isLoading } = useVoiceCall(call?.id ?? "", { enabled: !!call });
  const [isUpdating, setIsUpdating] = React.useState(false);

  const isHandled = !!call?.handled_at;

  const toggleHandled = async () => {
    if (!call) return;
    try {
      setIsUpdating(true);
      await onMarkHandled(call, !isHandled);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Sheet open={!!call} onOpenChange={onOpenChange}>
      <SheetContent
        side={isRtl ? "left" : "right"}
        className="flex w-full flex-col gap-0 p-0 sm:max-w-xl"
      >
        {call && (
          <>
            <SheetHeader className="space-y-2 border-b border-border/70 p-5 text-start sm:text-start">
              <SheetTitle className="pe-8 text-base">
                {call.intent || t("voice.inbox.title", "Follow-up Inbox")}
              </SheetTitle>
              <SheetDescription asChild>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span>{formatDateTime(call.started_at, i18n.language)}</span>
                  {call.agent_name && (
                    <Badge variant="outline" className="text-[10px]">
                      {call.agent_name}
                    </Badge>
                  )}
                  <SentimentChip value={call.sentiment} className="px-2 py-0 text-[10px]" />
                </div>
              </SheetDescription>
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                {call.caller_ref && (
                  <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                    <Phone className="h-3 w-3" />
                    {call.caller_ref}
                  </span>
                )}
                <span className="inline-flex items-center gap-1" dir="ltr">
                  <Clock className="h-3 w-3" />
                  {formatCallDuration(call.seconds)}
                </span>
              </div>
            </SheetHeader>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {isLoading || !detail ? (
                <div className="space-y-3" data-testid="inbox-drawer-loading">
                  <Skeleton className="h-28 w-full rounded-xl" />
                  <Skeleton className="h-48 w-full rounded-xl" />
                </div>
              ) : (
                <>
                  <CallSummaryCard call={detail} />
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-foreground">
                      {t("voice.calls.detail.transcript", "Transcript")}
                    </h4>
                    <TranscriptTimeline
                      turns={detail.transcript?.turns ?? []}
                      language={detail.transcript?.language ?? detail.language_detected ?? "ar"}
                      unavailable={detail.transcript?.unavailable || !detail.transcript}
                      className="max-h-[420px]"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-border/70 bg-muted/20 p-4">
              {canManage && assignees && onAssign && (
                <AssigneeSelect
                  value={call.assignee_id}
                  assignees={assignees}
                  unavailable={assigneesUnavailable}
                  onChange={(id) => onAssign(call, id)}
                  compact
                />
              )}
              <div className="ms-auto flex items-center gap-2">
                <Button size="sm" variant="ghost" asChild className="h-8 gap-1.5 text-xs">
                  <Link href={`/dashboard/calls/${call.id}`}>
                    <ExternalLink className="h-3.5 w-3.5" />
                    {t("voice.inbox.openFullPage", "Open full page")}
                  </Link>
                </Button>
                {canManage && (
                  <Button
                    size="sm"
                    className={cn("h-8 gap-1.5 text-xs")}
                    variant={isHandled ? "outline" : "default"}
                    onClick={toggleHandled}
                    disabled={isUpdating}
                  >
                    {isUpdating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : isHandled ? (
                      <RotateCcw className="h-3.5 w-3.5" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    {isHandled
                      ? t("voice.inbox.markOpen", "Reopen")
                      : t("voice.inbox.markHandled", "Mark handled")}
                  </Button>
                )}
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
