"use client";

import * as React from "react";
import { useEffect, useRef, useState, useImperativeHandle, forwardRef, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, PhoneCall, PhoneOff, Loader2 } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { fetchAgentTestToken, voiceErrorMessage } from "@/services/voiceService";
import type { VoiceLanguage, WidgetPosition } from "@/types/voice";
import { toast } from "sonner";
import { cn } from "@ahmedashrafgaber2018/ui";

export type PreviewState = "idle" | "connecting" | "listening" | "speaking" | "ended";

export interface WidgetPreviewConfig {
  agentId?: string;
  lang: VoiceLanguage;
  theme: string;
  position: WidgetPosition;
  title?: string;
  greeting?: string;
}

export interface WidgetPreviewProps {
  testKey?: string;
  config: WidgetPreviewConfig;
  agentId: string;
  onState?: (s: PreviewState) => void;
  height?: number;
  className?: string;
}

export interface WidgetPreviewHandle {
  startTestCall: () => Promise<void>;
  endTestCall: () => void;
  getState: () => PreviewState;
}

export const WidgetPreview = forwardRef<WidgetPreviewHandle, WidgetPreviewProps>(
  function WidgetPreview(
    { testKey = "pk_test_preview", config, agentId, onState, height = 520, className },
    ref,
  ) {
    const { t } = useTranslation();
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const [isReady, setIsReady] = useState(false);
    const [state, setState] = useState<PreviewState>("idle");
    const [isStartingCall, setIsStartingCall] = useState(false);

    const widgetUrl =
      process.env.NEXT_PUBLIC_VOICE_WIDGET_URL || "https://voice-runtime.rgeeb.com/widget.js";

    let voiceOrigin = "";
    let previewUrl = "";
    let isConfigValid = true;

    try {
      const explicitPreviewUrl = process.env.NEXT_PUBLIC_VOICE_PREVIEW_URL;
      if (explicitPreviewUrl) {
        previewUrl = explicitPreviewUrl;
        voiceOrigin = new URL(explicitPreviewUrl).origin;
      } else {
        // Default to local preview sandbox served by the Next.js app
        previewUrl = "/voice/preview.html";
        voiceOrigin = typeof window !== "undefined" ? window.location.origin : "*";
      }
    } catch {
      isConfigValid = false;
    }

    const isStartingCallRef = useRef(false);

    const updateState = (next: PreviewState) => {
      setState(next);
      if (onState) onState(next);
    };

    const postToIframe = (msg: unknown) => {
      if (iframeRef.current && iframeRef.current.contentWindow && voiceOrigin) {
        iframeRef.current.contentWindow.postMessage(msg, voiceOrigin);
      }
    };

    // Update config inside iframe on changes
    useEffect(() => {
      if (isReady) {
        postToIframe({ type: "rqeeb:config", config });
      }
    }, [config, isReady]);

    // Handle messages from iframe
    useEffect(() => {
      const handleMessage = (e: MessageEvent) => {
        if (!voiceOrigin || e.origin !== voiceOrigin) return;
        if (iframeRef.current && e.source !== iframeRef.current.contentWindow) return;

        const data = e.data;
        if (!data || !data.type) return;

        if (data.type === "rqeeb:ready") {
          setIsReady(true);
        } else if (data.type === "rqeeb:state") {
          updateState(data.state as PreviewState);
        } else if (data.type === "rqeeb:requestCall") {
          handleStartCall();
        } else if (data.type === "rqeeb:micWarning") {
          toast.warning(
            data.message ||
              t(
                "voice.install.micPermissionRequired",
                "يرجى السماح بالوصول إلى المايكروفون من إعدادات المتصفح للتحدث مع المساعد.",
              ),
          );
        } else if (data.type === "rqeeb:endCall") {
          updateState("ended");
        } else if (data.type === "rqeeb:disconnected") {
          const reason = data.reason;
          if (reason === 5 || reason === "ROOM_DELETED") {
            toast.error(
              t(
                "voice.install.roomDeletedByServer",
                "تم إنهاء الجلسة بواسطة السيرفر (ROOM_DELETED: قد يكون الحساب بحاجة لاشتراك صوتي مفعّل أو رصيد دقائق)",
              ),
            );
          } else if (reason === 4 || reason === "PARTICIPANT_REMOVED") {
            toast.error(
              t(
                "voice.install.participantRemoved",
                "تم إنهاء الاتصال من قبل السيرفر (PARTICIPANT_REMOVED)",
              ),
            );
          }
          updateState("ended");
        } else if (data.type === "rqeeb:error") {
          const rawMsg = String(data.message || "");
          if (
            !rawMsg.toLowerCase().includes("client initiated disconnect") &&
            !rawMsg.toLowerCase().includes("cancelled")
          ) {
            toast.error(rawMsg || t("voice.install.voiceError", "Voice error"));
          }
          updateState("ended");
        }
      };

      window.addEventListener("message", handleMessage);
      return () => {
        window.removeEventListener("message", handleMessage);
      };
    }, [voiceOrigin, agentId]);

    // Clean up call on unmount
    useEffect(() => {
      return () => {
        postToIframe({ type: "rqeeb:endCall" });
      };
    }, []);

    const handleStartCall = async () => {
      if (!agentId || isStartingCallRef.current) return;
      isStartingCallRef.current = true;
      setIsStartingCall(true);
      updateState("connecting");

      try {
        // Request microphone permission on user gesture at top-level window
        if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
          try {
            const tempStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            tempStream.getTracks().forEach((t) => t.stop());
          } catch (e) {
            console.warn("[WidgetPreview] Top-level mic check warning:", e);
          }
        }

        const tokenData = await fetchAgentTestToken(agentId);
        postToIframe({
          type: "rqeeb:startCall",
          token: tokenData.token,
          url: tokenData.url,
          room: tokenData.room,
          max_seconds: tokenData.max_seconds,
          language: tokenData.language,
        });
      } catch (err) {
        const msg = voiceErrorMessage(err, (k, d) => t(k, d));
        toast.error(msg);
        updateState("idle");
      } finally {
        setIsStartingCall(false);
        setTimeout(() => {
          isStartingCallRef.current = false;
        }, 1200);
      }
    };

    const handleEndCall = () => {
      postToIframe({ type: "rqeeb:endCall" });
      updateState("ended");
    };

    useImperativeHandle(ref, () => ({
      startTestCall: handleStartCall,
      endTestCall: handleEndCall,
      getState: () => state,
    }));

    const hostOrigin = typeof window !== "undefined" ? window.location.origin : "*";
    const iframeSrc = useMemo(() => {
      if (!previewUrl) return "";
      const iframeParams = new URLSearchParams({
        host: hostOrigin,
        key: testKey,
        agent: config.agentId || "",
        lang: config.lang,
        theme: config.theme,
        position: config.position,
        title: config.title || "",
        greeting: config.greeting || "",
      });
      return `${previewUrl}?${iframeParams.toString()}`;
    }, [
      previewUrl,
      hostOrigin,
      testKey,
      config.agentId,
      config.lang,
      config.theme,
      config.position,
      config.title,
      config.greeting,
    ]);

    if (!isConfigValid || !widgetUrl) {
      return (
        <div
          style={{ height }}
          className={cn(
            "flex flex-col items-center justify-center p-6 rounded-xl border border-dashed border-border bg-muted/20 text-center",
            className,
          )}
        >
          <AlertCircle className="w-8 h-8 text-muted-foreground mb-2" />
          <h4 className="font-semibold text-sm text-foreground">
            {t("voice.install.previewUnavailable", "Preview not configured")}
          </h4>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm">
            NEXT_PUBLIC_VOICE_WIDGET_URL is not configured properly in this environment.
          </p>
        </div>
      );
    }

    return (
      <div
        className={cn(
          "relative rounded-xl border border-border bg-card overflow-hidden shadow-xs",
          className,
        )}
      >
        {/* Device frame header */}
        <div
          className="flex items-center justify-between px-3 sm:px-4 py-2 border-b border-border bg-muted/40 text-xs gap-2"
          dir="ltr"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-red-400 shrink-0" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
            <span className="text-[11px] text-muted-foreground ms-1 sm:ms-2 font-mono truncate min-w-0">
              https://example.com/demo
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {state !== "idle" && state !== "ended" ? (
              <Button
                type="button"
                size="sm"
                variant="destructive"
                className="h-7 text-xs gap-1.5"
                onClick={handleEndCall}
              >
                <PhoneOff className="w-3.5 h-3.5" />
                <span>{t("voice.install.endTestCall", "End Call")}</span>
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="default"
                className="h-7 text-xs gap-1.5"
                disabled={isStartingCall || !agentId}
                onClick={handleStartCall}
              >
                {isStartingCall ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <PhoneCall className="w-3.5 h-3.5" />
                )}
                <span>{t("voice.install.startTestCall", "Test Call")}</span>
              </Button>
            )}
          </div>
        </div>

        {/* Iframe */}
        <iframe
          ref={iframeRef}
          src={iframeSrc}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          allow="microphone; autoplay"
          referrerPolicy="strict-origin"
          title={t("voice.install.preview", "Widget Preview")}
          style={{ height }}
          className="w-full border-0 bg-background min-h-[380px] max-h-[75vh]"
        />
      </div>
    );
  },
);
