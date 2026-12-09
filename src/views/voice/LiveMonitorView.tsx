"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Activity, Hand, PhoneCall, Radio, RefreshCw, ShieldAlert, UserCheck } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import { Card } from "@ahmedashrafgaber2018/ui";
import { LiveCallCard } from "@/components/voice/LiveCallCard";
import { LiveTranscript } from "@/components/voice/LiveTranscript";
import { TakeoverPanel } from "@/components/voice/TakeoverPanel";
import { VoiceSocketClient, type VoiceSocketStatus } from "@/lib/voice/voiceSocket";
import { cn } from "@ahmedashrafgaber2018/ui";
import { POLL_INTERVALS, queryKeys } from "@/lib/queryKeys";
import { useAuth } from "@/contexts/AuthContext";
import { useVoiceTenant, useVoiceCalls } from "@/services/voice/queries";
import { fetchVoiceCallLive } from "@/services/voiceService";
import type {
  LiveCallSnapshot,
  LiveCallStartedEvent,
  LiveCallTranscriptEvent,
  VoiceCallsQuery,
  VoiceAgentState,
} from "@/types/voice";

/** Per-call handoff/supervision state (from `voice.call.handoff_requested` and the `live` snapshot). */
interface LiveCallMeta {
  state: LiveCallSnapshot["state"];
  handoffReason: string | null;
  supervisorPresent: boolean;
}

function snapshotTurns(snapshot: LiveCallSnapshot): LiveCallTranscriptEvent["turn"][] {
  return (snapshot.turns ?? []).map((turn) => ({
    t: turn.t,
    role: (turn.role === "system" ? "agent" : turn.role) as "user" | "agent" | "supervisor",
    text: turn.text,
  }));
}

export function LiveMonitorView() {
  const { t } = useTranslation();
  const { data: tenant } = useVoiceTenant();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [activeCalls, setActiveCalls] = React.useState<LiveCallStartedEvent[]>([]);
  const [selectedCallId, setSelectedCallId] = React.useState<string | null>(null);
  const [agentStates, setAgentStates] = React.useState<Record<string, VoiceAgentState>>({});
  const [callMeta, setCallMeta] = React.useState<Record<string, LiveCallMeta>>({});
  const [transcripts, setTranscripts] = React.useState<
    Record<string, LiveCallTranscriptEvent["turn"][]>
  >({});
  const [socketStatus, setSocketStatus] = React.useState<VoiceSocketStatus>("connecting");
  const [channelAuthError, setChannelAuthError] = React.useState<number | null>(null);
  // Counts "connected" transitions: > 1 means the connection came back after a drop.
  const connectCountRef = React.useRef(0);
  const activeCallsRef = React.useRef<LiveCallStartedEvent[]>([]);
  activeCallsRef.current = activeCalls;

  const tenantId = tenant?.tenant_id || tenant?.id;
  const clientId = user?.clientId ?? null;

  /** Apply a `live` snapshot to the per-call state (turns, agent state, handoff, supervisor). */
  const applySnapshot = React.useCallback((callId: string, snapshot: LiveCallSnapshot) => {
    if (snapshot.live === false || snapshot.state === "ended") {
      setActiveCalls((prev) => prev.filter((c) => c.call_id !== callId));
      setSelectedCallId((curr) => (curr === callId ? null : curr));
      return;
    }
    if (snapshot.agent_state) {
      const agentState = snapshot.agent_state;
      setAgentStates((prev) => ({ ...prev, [callId]: agentState }));
    }
    setCallMeta((prev) => ({
      ...prev,
      [callId]: {
        state: snapshot.state ?? prev[callId]?.state ?? null,
        handoffReason: snapshot.handoff_reason ?? prev[callId]?.handoffReason ?? null,
        supervisorPresent: Boolean(snapshot.supervisor_present),
      },
    }));
    const turns = snapshotTurns(snapshot);
    if (turns.length > 0) {
      setTranscripts((prev) => {
        const existing = prev[callId] || [];
        if (existing.length >= turns.length) return prev;
        return { ...prev, [callId]: turns };
      });
    }
  }, []);

  /** Pusher is not durable: after a reconnect, refresh server state and every open call's snapshot. */
  const resyncAfterReconnect = React.useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKeys.voice.calls() });
    queryClient.invalidateQueries({ queryKey: queryKeys.voice.usage() });
    for (const call of activeCallsRef.current) {
      fetchVoiceCallLive(call.call_id)
        .then((snapshot) => applySnapshot(call.call_id, snapshot))
        .catch(() => {
          // snapshot expired or unavailable — keep the realtime state
        });
    }
  }, [applySnapshot, queryClient]);

  // Stable query: the most recent calls (no "in progress" filter exists on GET /calls).
  const callsQuery = React.useMemo<VoiceCallsQuery>(() => ({ per_page: 10 }), []);

  // Without a live Pusher connection the list is the only signal: poll it every 10 s
  // (foreground only); with the socket connected the events drive the view.
  const {
    data: recentCallsData,
    refetch,
    isFetching,
  } = useVoiceCalls(callsQuery, {
    enabled: Boolean(tenantId),
    refetchInterval: socketStatus === "connected" ? false : POLL_INTERVALS.TRANSIENT,
    refetchIntervalInBackground: false,
  });

  // Populate active calls from the recent-calls list. `GET /calls` has no "in progress" filter
  // (rows are written at calls/ended), so a candidate is confirmed through its `live` snapshot
  // and only `live: true` calls are shown; the snapshot also seeds the per-call state. Only rows
  // that started within the tenant's call limit can still be live, and at most 10 are probed.
  const maxCallSeconds = tenant?.limits?.max_call_seconds || 1800;
  React.useEffect(() => {
    if (!recentCallsData?.items) return;
    let cancelled = false;
    const known = new Set(activeCallsRef.current.map((c) => c.call_id));
    const horizon = Date.now() - (maxCallSeconds + 60) * 1000;
    const candidates = recentCallsData.items
      .filter((c) => !known.has(c.id))
      .filter((c) => {
        const started = Date.parse(c.started_at);
        return Number.isNaN(started) || started >= horizon;
      })
      .slice(0, 10);
    for (const c of candidates) {
      fetchVoiceCallLive(c.id)
        .then((snapshot) => {
          if (cancelled || snapshot.live !== true) return;
          setActiveCalls((prev) => {
            if (prev.some((p) => p.call_id === c.id)) return prev;
            const started: LiveCallStartedEvent = {
              call_id: c.id,
              agent_id: c.agent_id,
              agent_name: c.agent_name,
              caller_number: c.caller_ref || undefined,
              started_at: c.started_at,
              source: c.source,
            };
            return [...prev, started];
          });
          applySnapshot(c.id, snapshot);
        })
        .catch(() => {
          // no snapshot → the call is not live
        });
    }
    return () => {
      cancelled = true;
    };
  }, [recentCallsData, applySnapshot, maxCallSeconds]);

  React.useEffect(() => {
    if (!tenantId) return;

    const client = new VoiceSocketClient({
      tenantId,
      clientId,
      callbacks: {
        onStatusChange: (status) => {
          setSocketStatus(status);
          if (status === "connected") {
            connectCountRef.current += 1;
            setChannelAuthError(null);
            if (connectCountRef.current > 1) resyncAfterReconnect();
          }
        },
        onAuthError: (_channel, status) => {
          setChannelAuthError(status ?? 0);
        },
        onCallStarted: (event) => {
          setActiveCalls((prev) => {
            if (prev.some((c) => c.call_id === event.call_id)) return prev;
            return [event, ...prev];
          });
          setSelectedCallId((curr) => curr ?? event.call_id);
        },
        onTranscript: (event) => {
          setTranscripts((prev) => ({
            ...prev,
            [event.call_id]: [...(prev[event.call_id] || []), event.turn],
          }));
        },
        onCallEnded: (event) => {
          setActiveCalls((prev) => prev.filter((c) => c.call_id !== event.call_id));
          setSelectedCallId((curr) => (curr === event.call_id ? null : curr));
          setAgentStates((prev) => {
            const next = { ...prev };
            delete next[event.call_id];
            return next;
          });
          setCallMeta((prev) => {
            const next = { ...prev };
            delete next[event.call_id];
            return next;
          });
          // The ended event is authoritative (post-metering): refresh the lists it changes.
          queryClient.invalidateQueries({ queryKey: queryKeys.voice.calls() });
          queryClient.invalidateQueries({ queryKey: queryKeys.voice.usage() });
        },
        onHandoffRequested: (event) => {
          setCallMeta((prev) => ({
            ...prev,
            [event.call_id]: {
              state: "handoff_requested",
              handoffReason: event.reason ?? prev[event.call_id]?.handoffReason ?? null,
              supervisorPresent: prev[event.call_id]?.supervisorPresent ?? false,
            },
          }));
        },
        onAgentState: (event) => {
          setAgentStates((prev) => ({
            ...prev,
            [event.call_id]: event.agent_state,
          }));
        },
      },
    });

    client.connect();

    return () => {
      client.disconnect();
    };
  }, [tenantId, clientId, queryClient, resyncAfterReconnect]);

  // Foreground resume: the browser may have dropped events while the tab was hidden.
  React.useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") resyncAfterReconnect();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [resyncAfterReconnect]);

  // When selected call is null, default to first active call
  React.useEffect(() => {
    if (!selectedCallId && activeCalls.length > 0) {
      setSelectedCallId(activeCalls[0].call_id);
    }
  }, [selectedCallId, activeCalls]);

  // Restore live call snapshot turns and state upon reconnect or call selection (§5)
  React.useEffect(() => {
    if (!selectedCallId) return;

    let isMounted = true;
    fetchVoiceCallLive(selectedCallId)
      .then((snapshot) => {
        if (!isMounted || !snapshot) return;
        applySnapshot(selectedCallId, snapshot);
      })
      .catch(() => {
        // Snapshot not available or expired; continue with realtime stream
      });

    return () => {
      isMounted = false;
    };
  }, [selectedCallId, applySnapshot]);

  const selectedCall = activeCalls.find((c) => c.call_id === selectedCallId);
  const currentTranscript = selectedCallId ? transcripts[selectedCallId] || [] : [];
  const selectedMeta = selectedCallId ? callMeta[selectedCallId] : undefined;
  const waitingForHuman = selectedMeta?.state === "handoff_requested";
  const supervisorOnCall =
    selectedMeta?.state === "handoff" || Boolean(selectedMeta?.supervisorPresent);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {t("voice.live.title", "Live Call Monitor")}
            </h1>
            <Badge
              variant="outline"
              className={cn(
                "text-xs gap-1.5 shrink-0",
                socketStatus === "connected"
                  ? "border-status-success/40 text-status-success bg-status-success/10"
                  : socketStatus === "reconnecting"
                    ? "border-status-warning/40 text-status-warning bg-status-warning/10"
                    : "border-border bg-muted/40 text-muted-foreground",
              )}
              role="status"
              aria-live="polite"
            >
              <span
                className={cn(
                  "w-2 h-2 rounded-full",
                  socketStatus === "connected"
                    ? "bg-status-success animate-pulse"
                    : socketStatus === "reconnecting"
                      ? "bg-status-warning animate-bounce"
                      : "bg-muted-foreground",
                )}
                aria-hidden="true"
              />
              <span className="capitalize">
                {socketStatus === "connected"
                  ? t("voice.live.connected", "Live Feed")
                  : socketStatus === "reconnecting"
                    ? t("voice.live.reconnecting", "Reconnecting")
                    : t("voice.live.offline", "Polling Mode")}
              </span>
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {t(
              "voice.live.subtitle",
              "Monitor ongoing AI conversations, review transcripts, and take over seamlessly.",
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs"
            onClick={() => {
              // Manual refresh = the same resync as after a reconnect: list + every open snapshot.
              resyncAfterReconnect();
              refetch();
            }}
            disabled={isFetching}
          >
            <RefreshCw className={cn("w-3.5 h-3.5", isFetching && "animate-spin")} />
            <span>{t("common.refresh", "Refresh")}</span>
          </Button>
        </div>
      </div>

      {channelAuthError !== null && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-status-warning/40 bg-status-warning/10 p-3 text-sm text-foreground"
        >
          <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0 text-status-warning" />
          <p>
            {channelAuthError === 403
              ? t(
                  "voice.live.channelForbidden",
                  "Live updates need the Voice read permission (voice.read). The monitor is using polling until it is granted.",
                )
              : t(
                  "voice.live.channelAuthFailed",
                  "Live updates could not be authorised. The monitor is using polling.",
                )}
          </p>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Active Calls List (5 cols) */}
        <Card className="lg:col-span-5 flex flex-col overflow-hidden border-border/80 bg-card shadow-xs">
          <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-muted/25 px-4 py-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t("voice.live.activeCalls", {
                count: activeCalls.length,
                defaultValue: `Active Calls (${activeCalls.length})`,
              })}
            </span>
            <Badge
              variant="secondary"
              className="tabular-nums text-[11px] font-semibold px-2 py-0"
            >
              {activeCalls.length}
            </Badge>
          </div>

          <div className="flex-1 flex flex-col p-4">
            {activeCalls.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-border/80 bg-muted/15 px-6 py-10 min-h-[240px] lg:min-h-[340px]">
                <div className="w-12 h-12 rounded-full bg-primary/10 dark:bg-primary/20 text-primary flex items-center justify-center mb-3.5">
                  <Radio className="w-6 h-6 animate-pulse" />
                </div>
                <h3 className="font-semibold text-foreground text-sm">
                  {t("voice.live.none", "No Active Calls Right Now")}
                </h3>
                <p className="text-xs text-muted-foreground max-w-xs mt-1.5 leading-relaxed">
                  {t(
                    "voice.live.noneHint",
                    "Calls initiated from your website widget or telephone lines will appear here in real time.",
                  )}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[560px] overflow-y-auto pe-0.5">
                {activeCalls.map((call) => (
                  <LiveCallCard
                    key={call.call_id}
                    call={call}
                    isSelected={call.call_id === selectedCallId}
                    agentState={agentStates[call.call_id]}
                    waitingForHuman={callMeta[call.call_id]?.state === "handoff_requested"}
                    supervisorPresent={
                      callMeta[call.call_id]?.state === "handoff" ||
                      Boolean(callMeta[call.call_id]?.supervisorPresent)
                    }
                    onSelect={() => setSelectedCallId(call.call_id)}
                    onListen={() => setSelectedCallId(call.call_id)}
                    onTakeover={() => setSelectedCallId(call.call_id)}
                  />
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* Live Audio & Transcript (7 cols) */}
        <Card className="lg:col-span-7 flex flex-col overflow-hidden border-border/80 bg-card shadow-xs">
          {selectedCallId && selectedCall ? (
            <div className="flex-1 flex flex-col p-4 sm:p-5 space-y-5">
              {/* Call Info Header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border/60 dark:border-border/40 pb-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                    <PhoneCall className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-foreground truncate">
                      {selectedCall.agent_name ||
                        t("voice.agents.defaultTitle", "Customer Assistant")}
                    </h2>
                    <p className="text-xs text-muted-foreground font-mono truncate" dir="ltr">
                      {selectedCall.call_id}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                  {waitingForHuman && (
                    <Badge
                      variant="outline"
                      className="gap-1 border-status-warning/40 bg-status-warning/10 text-status-warning font-medium text-xs animate-pulse"
                    >
                      <Hand className="w-3 h-3" />
                      {t("voice.live.waitingForHuman", "Waiting for a human")}
                    </Badge>
                  )}
                  {supervisorOnCall && (
                    <Badge
                      variant="outline"
                      className="gap-1 border-status-info/40 bg-status-info/10 text-status-info font-medium text-xs"
                    >
                      <UserCheck className="w-3 h-3" />
                      {t("voice.live.supervisorOnCall", "Supervisor on the call")}
                    </Badge>
                  )}
                  <Badge
                    variant="outline"
                    className="gap-1.5 border-status-success/30 bg-status-success/10 text-status-success font-medium text-xs"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-status-success animate-pulse" />
                    {t("voice.live.inProgress", "In Progress")}
                  </Badge>
                </div>
              </div>

              {selectedMeta?.handoffReason && (
                <div className="flex items-start gap-2 rounded-lg border border-status-warning/30 bg-status-warning/5 px-3 py-2 text-xs">
                  <Hand className="w-3.5 h-3.5 mt-0.5 text-status-warning shrink-0" />
                  <div className="min-w-0">
                    <span className="font-semibold text-foreground me-1">
                      {t("voice.live.handoffReason", "Why the caller asked for a person")}:
                    </span>
                    <span className="text-muted-foreground break-words" dir="auto">
                      {selectedMeta.handoffReason}
                    </span>
                  </div>
                </div>
              )}

              {/* Takeover Control Panel */}
              <TakeoverPanel
                callId={selectedCallId}
                onTakeoverCompleted={() => {
                  // Handoff acknowledged
                }}
                onCallEnded={() => {
                  setActiveCalls((prev) => prev.filter((c) => c.call_id !== selectedCallId));
                  setSelectedCallId(null);
                }}
              />

              {/* Streaming Transcript */}
              <div className="space-y-2 flex-1 flex flex-col">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {t("voice.live.realtimeTranscript", "Real-Time Transcript")}
                  </span>
                </div>
                <div className="flex-1 rounded-xl border border-border/70 dark:border-border/60 bg-muted/20 dark:bg-muted/10">
                  <LiveTranscript turns={currentTranscript} />
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-muted/25 px-4 py-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("voice.live.realtimeTranscript", "Real-Time Transcript")}
                </span>
              </div>
              <div className="flex-1 flex flex-col p-4">
                <div className="flex-1 flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-border/80 bg-muted/15 px-6 py-10 min-h-[240px] lg:min-h-[340px] text-muted-foreground">
                  <div className="w-12 h-12 rounded-full bg-muted text-muted-foreground/70 flex items-center justify-center mb-3.5">
                    <Activity className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-medium text-foreground/80 max-w-sm">
                    {t(
                      "voice.live.selectCallHint",
                      "Select an active call to monitor audio and live transcript.",
                    )}
                  </p>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

export default LiveMonitorView;
