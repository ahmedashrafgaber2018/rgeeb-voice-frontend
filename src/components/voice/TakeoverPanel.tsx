"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  Headphones,
  MessageSquareText,
  Mic,
  MicOff,
  PhoneOff,
  RotateCcw,
  Send,
  Users,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Input } from "@ahmedashrafgaber2018/ui";
import { Progress } from "@ahmedashrafgaber2018/ui";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@ahmedashrafgaber2018/ui";
import { useVoicePermission } from "@/hooks/useVoicePermission";
import {
  MAX_WHISPER_CHARS,
  SupervisorClient,
  SupervisorError,
  type SupervisorConnectionState,
  type SupervisorRoomEvent,
} from "@/lib/voice/livekitClient";
import { fetchVoiceSuperviseToken, voiceErrorMessage } from "@/services/voiceService";

export interface TakeoverPanelProps {
  callId: string;
  onTakeoverCompleted?: () => void;
  onCallEnded?: () => void;
  /** Reliable `rqeeb.events` packets seen in the room (state, human.requested, call.ending…). */
  onRoomEvent?: (event: SupervisorRoomEvent) => void;
}

type Mode = "idle" | "listening" | "takeover";

export function TakeoverPanel({
  callId,
  onTakeoverCompleted,
  onCallEnded,
  onRoomEvent,
}: TakeoverPanelProps) {
  const { t } = useTranslation();
  const { manage: canManage } = useVoicePermission();

  const [mode, setMode] = React.useState<Mode>("idle");
  const [connection, setConnection] = React.useState<SupervisorConnectionState>("idle");
  const [audioLevel, setAudioLevel] = React.useState(0);
  const [isLoading, setIsLoading] = React.useState(false);
  const [micError, setMicError] = React.useState<string | null>(null);
  const [muted, setMuted] = React.useState(false);
  const [whisperText, setWhisperText] = React.useState("");
  const [otherSupervisors, setOtherSupervisors] = React.useState(0);
  const [endConfirmOpen, setEndConfirmOpen] = React.useState(false);
  // The browser blocked playback of the room audio (autoplay policy): needs a click.
  const [audioBlocked, setAudioBlocked] = React.useState(false);

  const clientRef = React.useRef<SupervisorClient | null>(null);
  const modeRef = React.useRef<Mode>("idle");
  modeRef.current = mode;
  const roomEventRef = React.useRef(onRoomEvent);
  roomEventRef.current = onRoomEvent;

  const resetLocal = React.useCallback(() => {
    setMode("idle");
    setMuted(false);
    setAudioLevel(0);
    setOtherSupervisors(0);
    setAudioBlocked(false);
  }, []);

  const dropClient = React.useCallback(() => {
    clientRef.current?.disconnect();
    clientRef.current = null;
  }, []);

  React.useEffect(() => {
    return () => {
      clientRef.current?.disconnect();
      clientRef.current = null;
    };
  }, [callId]);

  const describeError = React.useCallback(
    (err: unknown): string => {
      if (err instanceof SupervisorError) {
        switch (err.code) {
          case "mic_denied":
            return t("voice.live.micDenied", "Microphone access is required to take over.");
          case "token_expired":
            return t("voice.live.tokenExpired", "The session token expired. Please try again.");
          case "not_allowed":
            return t("voice.live.listenOnlyToken", "This session is listen-only.");
          case "whisper_blocked":
            return t("voice.live.whisperBlocked", "Whisper is not available during a takeover.");
          case "not_connected":
            return t("voice.live.notConnected", "Not connected to the call.");
          default:
            return t("voice.live.connectFailed", "Could not join the call audio.");
        }
      }
      return voiceErrorMessage(err, (k, d) => t(k, d));
    },
    [t],
  );

  /** (Re)joins the room. A listen-only client is replaced when speaking is needed. */
  const initClient = React.useCallback(
    async (canSpeak: boolean): Promise<SupervisorClient> => {
      const existing = clientRef.current;
      if (existing?.getIsConnected()) {
        if (!canSpeak || existing.getCanSpeak()) return existing;
        existing.disconnect();
        clientRef.current = null;
      }
      const tokenData = await fetchVoiceSuperviseToken(callId, canSpeak);
      const client = new SupervisorClient({
        url: tokenData.url || tokenData.livekit_url || "",
        token: tokenData.token,
        canSpeak: tokenData.can_speak,
        onAudioLevel: setAudioLevel,
        onConnectionState: setConnection,
        onSupervisorsChanged: setOtherSupervisors,
        onAudioPlaybackChanged: (canPlayback) => setAudioBlocked(!canPlayback),
        onRoomEvent: (evt) => roomEventRef.current?.(evt),
        onError: (err) => {
          toast.error(describeError(err));
        },
        onDisconnected: () => {
          if (clientRef.current === client) clientRef.current = null;
          if (modeRef.current !== "idle") {
            toast.info(t("voice.live.disconnectedFromRoom", "Disconnected from the call audio."));
          }
          resetLocal();
        },
      });
      clientRef.current = client;
      try {
        await client.connect();
      } catch (err) {
        if (clientRef.current === client) clientRef.current = null;
        throw err;
      }
      return client;
    },
    [callId, describeError, resetLocal, t],
  );

  const handleListen = async () => {
    try {
      setIsLoading(true);
      setMicError(null);
      await initClient(false);
      setMode("listening");
      toast.info(t("voice.live.listeningStarted", "Joined the call as a silent listener."));
    } catch (err) {
      toast.error(describeError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleTakeover = async () => {
    try {
      setIsLoading(true);
      setMicError(null);
      const client = await initClient(true);
      await client.startTakeover();
      setMuted(false);
      setMode("takeover");
      onTakeoverCompleted?.();
      toast.success(
        t("voice.live.takeoverActive", "You have taken over the call. The AI is paused."),
      );
    } catch (err) {
      if (err instanceof SupervisorError && err.code === "mic_denied") {
        setMicError(describeError(err));
      } else {
        toast.error(describeError(err));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleHandback = async () => {
    await clientRef.current?.stopTakeover();
    setMuted(false);
    setMode("listening");
    toast.info(t("voice.live.handedBack", "Handed the call back to the AI agent."));
  };

  const handleStopListening = () => {
    dropClient();
    resetLocal();
  };

  const toggleMute = React.useCallback(async () => {
    if (modeRef.current !== "takeover") return;
    const next = !muted;
    await clientRef.current?.setMuted(next);
    setMuted(clientRef.current?.getIsMuted() ?? next);
  }, [muted]);

  // A whisper needs a speak-capable token (listen-only tokens cannot publish data). From
  // listen mode the room is re-joined with `can_speak: true` first — the same path as a takeover —
  // which keeps the AI running; only a takeover packet pauses it.
  const handleWhisper = async () => {
    const text = whisperText.trim();
    if (!text) return;
    try {
      const client = await initClient(true);
      await client.whisper(text);
      setWhisperText("");
      toast.success(t("voice.live.whisperSent", "Whisper sent to the agent."));
    } catch (err) {
      toast.error(describeError(err));
    }
  };

  const confirmEndCall = async () => {
    setEndConfirmOpen(false);
    await clientRef.current?.endCall();
    clientRef.current = null;
    resetLocal();
    onCallEnded?.();
    toast.success(t("voice.live.callEndedSuccess", "Call ended by the supervisor."));
  };

  // Keyboard: Space toggles mute during a takeover, Esc asks to end the call.
  const onPanelKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (mode !== "takeover") return;
    const target = e.target as HTMLElement | null;
    const typing =
      target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.isContentEditable;
    if (e.key === " " && !typing) {
      e.preventDefault();
      void toggleMute();
    } else if (e.key === "Escape") {
      e.preventDefault();
      setEndConfirmOpen(true);
    }
  };

  const connectionLabel: Record<SupervisorConnectionState, string> = {
    idle: t("voice.live.idle", "Idle"),
    connecting: t("voice.live.connecting", "Connecting…"),
    connected: t("voice.live.connectedAudio", "Live"),
    reconnecting: t("voice.live.reconnecting", "Reconnecting…"),
    disconnected: t("voice.live.disconnected", "Disconnected"),
  };
  const dotClass =
    mode === "takeover"
      ? "bg-primary animate-ping"
      : connection === "connected"
        ? "bg-status-success"
        : connection === "connecting" || connection === "reconnecting"
          ? "bg-status-warning animate-pulse"
          : "bg-muted-foreground/40";

  if (!canManage) {
    return (
      <div
        className="p-4 rounded-xl border border-border/60 bg-card/60 text-xs text-muted-foreground"
        data-testid="takeover-readonly"
      >
        {t(
          "voice.live.manageRequired",
          "Listening in and taking over calls needs the manage permission.",
        )}
      </div>
    );
  }

  return (
    <div
      className="p-4 rounded-xl border border-border/60 bg-card/60 backdrop-blur space-y-4"
      role="group"
      aria-label={t("voice.live.supervisorControl", "Supervisor Console")}
      onKeyDown={onPanelKeyDown}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">
            {t("voice.live.supervisorControl", "Supervisor Console")}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {otherSupervisors > 0 && (
            <span
              className="flex items-center gap-1 text-xs text-muted-foreground"
              title={t("voice.live.otherSupervisors", "Other supervisors on the call")}
            >
              <Users className="w-3.5 h-3.5" />
              {otherSupervisors}
            </span>
          )}
          <div className="flex items-center gap-1.5" data-testid="takeover-connection">
            <span className={`w-2 h-2 rounded-full ${dotClass}`} />
            <span className="text-xs font-medium text-muted-foreground uppercase">
              {mode === "takeover"
                ? t("voice.live.takeover", "Take over")
                : mode === "listening"
                  ? t("voice.live.listening", "Listening")
                  : connectionLabel[connection]}
            </span>
          </div>
        </div>
      </div>

      {audioBlocked && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-status-warning/10 border border-status-warning/30 text-xs"
          data-testid="takeover-audio-blocked"
        >
          <span className="text-foreground">
            {t(
              "voice.live.audioBlocked",
              "Your browser blocked the call audio. Click to enable it.",
            )}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 text-xs"
            onClick={async () => {
              try {
                await clientRef.current?.startAudio();
                setAudioBlocked(!(clientRef.current?.getCanPlaybackAudio() ?? true));
              } catch (err) {
                toast.error(describeError(err));
              }
            }}
          >
            {t("voice.live.enableAudio", "Enable audio")}
          </Button>
        </div>
      )}

      {micError && (
        <div
          role="alert"
          className="flex items-center gap-2 p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{micError}</span>
        </div>
      )}

      {mode === "takeover" && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5 text-primary font-medium">
              {muted ? (
                <MicOff className="w-3.5 h-3.5" />
              ) : (
                <Mic className="w-3.5 h-3.5 animate-pulse" />
              )}
              {muted
                ? t("voice.live.micMuted", "Microphone muted")
                : t("voice.live.yourMic", "Your microphone")}
            </span>
            <span className="font-mono" aria-live="off">
              {audioLevel}%
            </span>
          </div>
          <Progress
            value={audioLevel}
            className="h-1.5 bg-primary/20"
            aria-label={t("voice.live.yourMic", "Your microphone")}
          />
        </div>
      )}

      {mode === "listening" && (
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void handleWhisper();
          }}
        >
          <MessageSquareText className="w-4 h-4 text-muted-foreground shrink-0" />
          <Input
            value={whisperText}
            onChange={(e) => setWhisperText(e.target.value.slice(0, MAX_WHISPER_CHARS))}
            placeholder={t("voice.live.whisperPlaceholder", "Whisper an instruction to the agent…")}
            aria-label={t("voice.live.whisper", "Whisper to the agent")}
            className="h-8 text-xs"
            maxLength={MAX_WHISPER_CHARS}
            dir="auto"
          />
          <Button
            type="submit"
            size="sm"
            variant="outline"
            className="h-8 px-2.5"
            disabled={!whisperText.trim()}
            aria-label={t("voice.live.whisperSend", "Send whisper")}
          >
            <Send className="w-3.5 h-3.5" />
          </Button>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {mode === "idle" && (
          <>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 text-xs"
              onClick={handleListen}
              disabled={isLoading}
              aria-label={t("voice.live.listen", "Listen")}
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>{t("voice.live.listen", "Listen")}</span>
            </Button>
            <Button
              size="sm"
              className="gap-1.5 text-xs"
              onClick={handleTakeover}
              disabled={isLoading}
              aria-label={t("voice.live.takeover", "Take over")}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>{t("voice.live.takeover", "Take over")}</span>
            </Button>
          </>
        )}

        {mode === "listening" && (
          <>
            <Button
              size="sm"
              className="gap-1.5 text-xs"
              onClick={handleTakeover}
              disabled={isLoading}
              aria-label={t("voice.live.takeover", "Take over")}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>{t("voice.live.takeover", "Take over")}</span>
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="gap-1.5 text-xs text-muted-foreground"
              onClick={handleStopListening}
              aria-label={t("voice.live.stopListening", "Stop listening")}
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>{t("voice.live.stopListening", "Stop listening")}</span>
            </Button>
          </>
        )}

        {mode === "takeover" && (
          <>
            <Button
              size="sm"
              variant={muted ? "secondary" : "outline"}
              className="gap-1.5 text-xs"
              onClick={() => void toggleMute()}
              aria-pressed={muted}
              aria-label={muted ? t("voice.live.unmute", "Unmute") : t("voice.live.mute", "Mute")}
            >
              {muted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{muted ? t("voice.live.unmute", "Unmute") : t("voice.live.mute", "Mute")}</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 text-xs border-primary/30 text-primary hover:text-primary"
              onClick={() => void handleHandback()}
              aria-label={t("voice.live.handBack", "Hand back to AI")}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t("voice.live.handBack", "Hand back to AI")}</span>
            </Button>
            <Button
              size="sm"
              variant="destructive"
              className="gap-1.5 text-xs"
              onClick={() => setEndConfirmOpen(true)}
              aria-label={t("voice.live.end", "End call")}
            >
              <PhoneOff className="w-3.5 h-3.5" />
              <span>{t("voice.live.end", "End call")}</span>
            </Button>
          </>
        )}
      </div>

      <AlertDialog open={endConfirmOpen} onOpenChange={setEndConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("voice.live.endConfirmTitle", "End this call?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t(
                "voice.live.endConfirmDesc",
                "The caller will be disconnected and the call outcome recorded as handed off.",
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel", "Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => void confirmEndCall()}
            >
              {t("voice.live.end", "End call")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
