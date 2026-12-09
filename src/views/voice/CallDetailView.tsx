"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  PhoneCall,
  CheckCircle,
  AlertCircle,
  Clock,
  ExternalLink,
  Shield,
  Calendar,
  User,
  Bot,
  Globe,
  Copy,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import { Skeleton } from "@ahmedashrafgaber2018/ui";
import { OutcomeChip } from "@/components/voice/OutcomeChip";
import { SentimentChip } from "@/components/voice/SentimentChip";
import { CallSummaryCard } from "@/components/voice/CallSummaryCard";
import { TranscriptTimeline } from "@/components/voice/TranscriptTimeline";
import {
  useVoiceCall,
  useVoiceTenant,
  useVoiceMutations,
  useVoiceAssignees,
} from "@/services/voice/queries";
import { AssigneeSelect, assigneeName } from "@/components/voice/AssigneeSelect";
import { formatCallDuration, billableMinutes, formatDateTime } from "@/lib/voice/format";
import { isAr } from "@/lib/i18n";
import { useVoicePermission } from "@/hooks/useVoicePermission";
import { voiceErrorMessage } from "@/services/voiceService";
import { toast } from "sonner";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface CallDetailViewProps {
  id: string;
}

export function CallDetailView({ id }: CallDetailViewProps) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const isArabic = isAr(i18n);

  const { manage: canManage } = useVoicePermission();
  const { data: tenant } = useVoiceTenant();
  const { data: call, isLoading, isError, error, refetch, isFetching } = useVoiceCall(id);
  const { markHandled, updateCall } = useVoiceMutations();
  const {
    data: assignees = [],
    isError: assigneesError,
    isLoading: assigneesLoading,
    fetchStatus: assigneesFetchStatus,
  } = useVoiceAssignees({ enabled: canManage });
  // Not fetched at all (no employees permission) or failed (403): offer no empty select.
  const assigneesUnavailable =
    assigneesError ||
    (!assigneesLoading && assigneesFetchStatus === "idle" && assignees.length === 0);

  const handleAssign = async (assigneeId: number | null) => {
    if (!call) return;
    try {
      await updateCall.mutateAsync({ callId: call.id, input: { assignee_id: assigneeId } });
      toast.success(
        assigneeId === null
          ? t("voice.calls.detail.unassignedToast", "Follow-up unassigned")
          : t("voice.calls.detail.assignedToast", "Follow-up assigned"),
      );
    } catch (err: unknown) {
      toast.error(voiceErrorMessage(err, (k, d) => t(k, d)));
    }
  };

  const handleMarkHandled = async () => {
    if (!call) return;
    try {
      const res = await markHandled.mutateAsync(call.id);
      toast.success((res as any)?.message || t("voice.calls.detail.handled", "Marked as handled"));
    } catch (err: unknown) {
      toast.error(voiceErrorMessage(err, (k, d) => t(k, d)));
    }
  };

  const handleCopyId = async () => {
    if (!call) return;
    try {
      await navigator.clipboard.writeText(call.id);
      toast.success(t("common.copied", "Copied"));
    } catch {
      toast.error(t("common.copyFailed", "Could not copy"));
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-24 rounded-lg" />
          <Skeleton className="h-9 w-48 rounded-lg" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Skeleton className="h-48 w-full rounded-2xl" />
            <Skeleton className="h-96 w-full rounded-2xl" />
          </div>
          <div>
            <Skeleton className="h-72 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !call) {
    const errStatus =
      (error as { status?: number; response?: { status?: number } } | null)?.status ??
      (error as { response?: { status?: number } } | null)?.response?.status;
    // A 404 (or an empty payload) is a missing record; anything else is a load failure worth retrying.
    const notFound = !isError || errStatus === 404;
    return (
      <div className="p-12 text-center border border-dashed rounded-2xl bg-card space-y-4">
        <AlertCircle
          className={cn(
            "w-10 h-10 mx-auto",
            notFound ? "text-muted-foreground" : "text-destructive",
          )}
        />
        <h2 className="text-lg font-bold text-foreground">
          {notFound
            ? t("voice.calls.detail.notFound", "Call record not found.")
            : t("voice.calls.detail.loadFailed", "Couldn't load this call.")}
        </h2>
        {!notFound && (
          <p className="text-sm text-muted-foreground">
            {voiceErrorMessage(error, (k, d) => t(k, d))}
          </p>
        )}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
          {!notFound && (
            <Button onClick={() => refetch()} disabled={isFetching} className="gap-2">
              <RefreshCw className={cn("w-4 h-4", isFetching && "animate-spin")} />
              <span>{t("common.retry", "Retry")}</span>
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => router.push("/dashboard/calls")}
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            <span>{t("voice.calls.detail.back", "Back to Calls")}</span>
          </Button>
        </div>
      </div>
    );
  }

  const turns = call.transcript?.turns || [];
  const retentionDays = tenant?.retention_days ?? 30;

  return (
    <div className="space-y-6">
      {/* Top Bar / Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border/80 dark:border-border/60">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => router.push("/dashboard/calls")}
            className="h-8 px-2.5 text-xs gap-1.5"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            <span>{t("voice.calls.detail.back", "Back to Calls")}</span>
          </Button>

          <div className="h-4 w-px bg-border/80 dark:bg-border/60" />

          <div className="flex items-center gap-2 min-w-0">
            <h1
              className="text-base sm:text-lg font-bold tracking-tight text-foreground font-mono truncate max-w-[60vw] sm:max-w-xs"
              dir="ltr"
              title={call.id}
            >
              #{call.id}
            </h1>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0 text-muted-foreground"
              onClick={handleCopyId}
              aria-label={t("voice.calls.detail.copyId", "Copy call ID")}
              title={t("voice.calls.detail.copyId", "Copy call ID")}
            >
              <Copy className="w-3.5 h-3.5" />
            </Button>
            <OutcomeChip outcome={call.outcome} source={call.source} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {canManage && (
            <AssigneeSelect
              value={call.assignee_id}
              assignees={assignees}
              onChange={handleAssign}
              isPending={updateCall.isPending}
              unavailable={assigneesUnavailable}
              compact
            />
          )}

          {call.needs_followup && !call.handled_at && canManage && (
            <Button
              type="button"
              size="sm"
              onClick={handleMarkHandled}
              disabled={markHandled.isPending}
              className="h-8 text-xs gap-1.5 w-full sm:w-auto"
            >
              {markHandled.isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle className="w-3.5 h-3.5" />
              )}
              <span>{t("voice.calls.detail.markHandled", "Mark handled")}</span>
            </Button>
          )}

          {call.agent_id && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => router.push(`/dashboard/agents/${call.agent_id}`)}
              className="h-8 text-xs gap-1.5 w-full sm:w-auto border-border dark:border-border/70"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{t("voice.calls.detail.openAgent", "Open Agent Settings")}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: AI Summary & Transcript */}
        <div className="lg:col-span-2 space-y-6">
          <CallSummaryCard call={call} />
          <TranscriptTimeline
            turns={turns}
            language={call.transcript?.language || call.language_detected || "ar"}
            unavailable={call.transcript?.unavailable ?? false}
          />
        </div>

        {/* Right Column: Metadata & Details */}
        <div className="space-y-6">
          <div className="p-5 rounded-2xl border border-border bg-card space-y-4 shadow-xs">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-primary" />
              <span>{t("common.details", "Call Details")}</span>
            </h3>

            <dl className="space-y-3 text-xs">
              <div className="flex justify-between items-center py-1.5 border-b border-border/60">
                <dt className="text-muted-foreground">{t("voice.calls.columns.agent", "Agent")}</dt>
                <dd className="font-semibold text-foreground">{call.agent_name || "—"}</dd>
              </div>

              <div className="flex justify-between items-center py-1.5 border-b border-border/60">
                <dt className="text-muted-foreground">
                  {t("voice.calls.columns.duration", "Duration")}
                </dt>
                <dd className="font-mono text-foreground">
                  {formatCallDuration(call.seconds)}{" "}
                  <span className="text-muted-foreground">
                    (
                    {t("voice.calls.detail.billableMinutes", "{{count}} billable min", {
                      count: billableMinutes(call.seconds),
                    })}
                    )
                  </span>
                </dd>
              </div>

              <div className="flex justify-between items-center py-1.5 border-b border-border/60">
                <dt className="text-muted-foreground">
                  {t("voice.calls.columns.started", "Started")}
                </dt>
                <dd className="text-foreground">
                  {formatDateTime(call.started_at, isArabic ? "ar" : "en")}
                </dd>
              </div>

              {call.ended_at && (
                <div className="flex justify-between items-center py-1.5 border-b border-border/60">
                  <dt className="text-muted-foreground">{t("common.ended", "Ended")}</dt>
                  <dd className="text-foreground">
                    {formatDateTime(call.ended_at, isArabic ? "ar" : "en")}
                  </dd>
                </div>
              )}

              <div className="flex justify-between items-center py-1.5 border-b border-border/60">
                <dt className="text-muted-foreground">
                  {t("voice.calls.columns.source", "Source")}
                </dt>
                <dd className="text-foreground">
                  {t(`voice.calls.source.${call.source}`, call.source)}
                </dd>
              </div>

              <div className="flex justify-between items-center py-1.5 border-b border-border/60">
                <dt className="text-muted-foreground">
                  {t("voice.calls.detail.language", "Language")}
                </dt>
                <dd className="text-foreground">
                  {call.language_detected
                    ? t(
                        `voice.calls.detail.languages.${call.language_detected}`,
                        call.language_detected.toUpperCase(),
                      )
                    : "—"}
                </dd>
              </div>

              {call.caller_ref && (
                <div className="flex justify-between items-center py-1.5 border-b border-border/60">
                  <dt className="text-muted-foreground">
                    {t("voice.calls.detail.caller", "Caller Ref")}
                  </dt>
                  <dd
                    className="font-mono text-muted-foreground text-[11px] truncate max-w-[150px]"
                    dir="ltr"
                    title={call.caller_ref}
                  >
                    {call.caller_ref}
                  </dd>
                </div>
              )}

              <div className="flex justify-between items-center py-1.5">
                <dt className="text-muted-foreground">
                  {t("voice.calls.detail.assignee", "Assigned to")}
                </dt>
                <dd className="text-foreground truncate max-w-[180px]" data-testid="call-assignee">
                  {assigneeName(call.assignee_id, assignees) ?? (
                    <span className="text-muted-foreground">
                      {t("voice.calls.detail.unassigned", "Unassigned")}
                    </span>
                  )}
                </dd>
              </div>

              <div className="flex justify-between items-center py-1.5">
                <dt className="text-muted-foreground">
                  {t("voice.calls.columns.followup", "Follow-up")}
                </dt>
                <dd>
                  {call.needs_followup ? (
                    call.handled_at ? (
                      <Badge
                        variant="outline"
                        className="bg-status-success/10 text-status-success border-status-success/20 text-[11px] gap-1"
                        title={formatDateTime(call.handled_at, isArabic ? "ar" : "en")}
                      >
                        <CheckCircle className="w-3 h-3" />
                        <span>{t("voice.calls.detail.handled", "Handled")}</span>
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="bg-primary/10 text-primary border-primary/30 text-[11px] gap-1"
                      >
                        <AlertCircle className="w-3 h-3" />
                        <span>{t("voice.calls.filters.followup", "Needs Follow-up")}</span>
                      </Badge>
                    )
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </dd>
              </div>
            </dl>
          </div>

          {/* Privacy & Retention Notice */}
          <div className="p-4 rounded-xl border border-border/60 bg-muted/30 text-xs text-muted-foreground space-y-1.5">
            <div className="flex items-center gap-1.5 font-medium text-foreground">
              <Shield className="w-3.5 h-3.5 text-primary" />
              <span>{t("voice.calls.detail.privacyTitle", "Privacy & Data Retention")}</span>
            </div>
            <p className="leading-relaxed">
              {t(
                "voice.calls.detail.retentionNotice",
                "Transcripts and call metadata are stored securely and retained for {{days}} days per your tenant policy.",
                { days: retentionDays },
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
