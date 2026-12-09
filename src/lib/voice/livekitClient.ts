/**
 * Supervisor client for a live Voice call (VOICE_PHASE2 §6).
 *
 * Joins the call's LiveKit room with the short-lived token from
 * `POST /customer/voice/calls/{id}/supervise-token`, plays the room audio (listen), and — with a
 * speak-capable token — publishes the supervisor microphone plus reliable data packets on topic
 * `rqeeb.supervisor` (`takeover`, `resume`, `whisper`, `end`). Room events arrive as reliable JSON
 * on topic `rqeeb.events`.
 *
 * `livekit-client` is loaded with a dynamic import so it is code-split out of the dashboard bundle
 * and never evaluated at module load (tests mock the module).
 */
import type {
  LocalTrackPublication,
  Participant,
  RemoteTrack,
  Room as LiveKitRoom,
  Track as LiveKitTrack,
} from "livekit-client";

export type SupervisorAction = "takeover" | "resume" | "whisper" | "end";
export type SupervisorConnectionState =
  "idle" | "connecting" | "connected" | "reconnecting" | "disconnected";
export type SupervisorErrorCode =
  | "mic_denied"
  | "token_expired"
  | "not_allowed"
  | "connect_failed"
  | "whisper_blocked"
  | "not_connected";

export class SupervisorError extends Error {
  readonly code: SupervisorErrorCode;

  constructor(code: SupervisorErrorCode, message?: string) {
    super(message ?? code);
    this.name = "SupervisorError";
    this.code = code;
  }
}

/** One reliable `rqeeb.events` packet published by the agent worker in the room. */
export interface SupervisorRoomEvent {
  type:
    "call.started" | "turn" | "tool" | "state" | "human.requested" | "call.ending" | (string & {});
  state?: "listening" | "thinking" | "speaking" | "handoff_requested" | "handoff";
  reason?: string;
  [key: string]: unknown;
}

export interface SupervisorClientOptions {
  url: string;
  token: string;
  canSpeak?: boolean;
  onAudioLevel?: (level: number) => void;
  onError?: (err: Error) => void;
  onDisconnected?: () => void;
  onConnectionState?: (state: SupervisorConnectionState) => void;
  onRoomEvent?: (event: SupervisorRoomEvent) => void;
  /** Number of OTHER supervisors currently in the room. */
  onSupervisorsChanged?: (count: number) => void;
  /**
   * The browser allowed (true) or blocked (false) audio playback — a blocked state needs a
   * user gesture, see `startAudio()`. Mirrors LiveKit `RoomEvent.AudioPlaybackStatusChanged`.
   */
  onAudioPlaybackChanged?: (canPlayback: boolean) => void;
}

export const SUPERVISOR_TOPIC = "rqeeb.supervisor";
export const EVENTS_TOPIC = "rqeeb.events";
export const MAX_PACKET_BYTES = 2048;
export const MAX_WHISPER_CHARS = 500;
const SUPERVISOR_IDENTITY_PREFIX = "supervisor";

type AnyHandler = (...args: never[]) => void;

const encode = (text: string): Uint8Array => new TextEncoder().encode(text);
const decode = (bytes: Uint8Array): string => new TextDecoder().decode(bytes);

export function isSupervisorIdentity(identity: string | undefined | null): boolean {
  return (identity ?? "").toLowerCase().startsWith(SUPERVISOR_IDENTITY_PREFIX);
}

function classifyConnectError(err: unknown): SupervisorError {
  const e = err as {
    message?: string;
    status?: number;
    reason?: number;
    name?: string;
  };
  const message = e?.message ?? "";
  if (
    e?.status === 401 ||
    e?.status === 403 ||
    /token|unauthori|expired|forbidden/i.test(message)
  ) {
    return new SupervisorError("token_expired", message || "token_expired");
  }
  return new SupervisorError("connect_failed", message || "connect_failed");
}

export function isMicDenied(err: unknown): boolean {
  const e = err as { name?: string; message?: string };
  return (
    e?.name === "NotAllowedError" ||
    e?.name === "PermissionDeniedError" ||
    e?.name === "NotFoundError" ||
    /permission|denied|not allowed/i.test(e?.message ?? "")
  );
}

export class SupervisorClient {
  private readonly options: SupervisorClientOptions;
  private room: LiveKitRoom | null = null;
  private lk: typeof import("livekit-client") | null = null;
  private state: SupervisorConnectionState = "idle";
  private isPublishing = false;
  private muted = false;
  private audioElements = new Map<string, HTMLMediaElement[]>();
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private animFrameId: number | null = null;
  private vuSource: MediaStreamAudioSourceNode | null = null;

  constructor(options: SupervisorClientOptions) {
    this.options = options;
  }

  // ── lifecycle ────────────────────────────────────────────────────────────

  public async connect(): Promise<void> {
    if (this.room) return;
    this.setState("connecting");
    let lk: typeof import("livekit-client");
    try {
      lk = this.lk ?? (await import("livekit-client"));
      this.lk = lk;
    } catch (err) {
      this.setState("disconnected");
      const wrapped = new SupervisorError("connect_failed", "livekit-client unavailable");
      this.options.onError?.(wrapped);
      throw wrapped;
    }

    const room = new lk.Room({ adaptiveStream: true, dynacast: true });
    this.bindRoomEvents(room, lk);
    try {
      await room.connect(this.options.url, this.options.token);
    } catch (err) {
      this.unbindRoom(room);
      this.setState("disconnected");
      const wrapped = classifyConnectError(err);
      this.options.onError?.(wrapped);
      throw wrapped;
    }
    this.room = room;
    this.setState("connected");
    this.emitSupervisors();
    if (!room.canPlaybackAudio) this.options.onAudioPlaybackChanged?.(false);
  }

  public disconnect(): void {
    const room = this.room;
    this.room = null;
    this.stopPublishingLocally();
    this.detachAllAudio();
    if (room) {
      this.unbindRoom(room);
      void Promise.resolve(room.disconnect()).catch(() => {});
    }
    if (this.state !== "idle") {
      this.setState("disconnected");
      this.options.onDisconnected?.();
    }
    this.state = "idle";
  }

  // ── getters ──────────────────────────────────────────────────────────────

  public getCanSpeak(): boolean {
    return this.options.canSpeak ?? false;
  }

  public getIsPublishing(): boolean {
    return this.isPublishing;
  }

  public getIsConnected(): boolean {
    return this.room !== null && (this.state === "connected" || this.state === "reconnecting");
  }

  public getIsMuted(): boolean {
    return this.muted;
  }

  public getConnectionState(): SupervisorConnectionState {
    return this.state;
  }

  /** False when the browser blocked playback of the room audio (autoplay policy). */
  public getCanPlaybackAudio(): boolean {
    return this.room ? this.room.canPlaybackAudio : true;
  }

  /** Resume blocked playback; must be called from a user gesture (a button click). */
  public async startAudio(): Promise<void> {
    if (!this.room) throw new SupervisorError("not_connected");
    try {
      await this.room.startAudio();
    } catch (err) {
      const wrapped = new SupervisorError(
        "connect_failed",
        (err as Error)?.message || "audio playback blocked",
      );
      this.options.onError?.(wrapped);
      throw wrapped;
    }
    this.options.onAudioPlaybackChanged?.(this.room.canPlaybackAudio);
  }

  public getOtherSupervisorCount(): number {
    if (!this.room) return 0;
    let n = 0;
    this.room.remoteParticipants.forEach((p: Participant) => {
      if (isSupervisorIdentity(p.identity)) n += 1;
    });
    return n;
  }

  // ── supervisor data packets ──────────────────────────────────────────────

  /**
   * Publishes one reliable packet on `rqeeb.supervisor`. Returns false when the packet was not
   * sent (not connected, listen-only token, oversized, or whisper during a takeover).
   */
  public async publishSupervisorAction(action: SupervisorAction, text?: string): Promise<boolean> {
    if (!this.room || !this.getIsConnected()) return false;
    if (!this.getCanSpeak()) return false;
    if (action === "whisper" && this.isPublishing) return false;
    const payload =
      action === "whisper"
        ? { action, text: (text ?? "").slice(0, MAX_WHISPER_CHARS) }
        : { action };
    const bytes = encode(JSON.stringify(payload));
    if (bytes.byteLength > MAX_PACKET_BYTES) return false;
    try {
      await this.room.localParticipant.publishData(
        bytes as Parameters<LiveKitRoom["localParticipant"]["publishData"]>[0],
        {
          reliable: true,
          topic: SUPERVISOR_TOPIC,
        },
      );
      return true;
    } catch (err) {
      this.options.onError?.(err instanceof Error ? err : new Error(String(err)));
      return false;
    }
  }

  /** Whisper to the agent (only before a takeover). */
  public async whisper(text: string): Promise<void> {
    if (!this.getIsConnected()) throw new SupervisorError("not_connected");
    if (!this.getCanSpeak()) throw new SupervisorError("not_allowed");
    if (this.isPublishing) throw new SupervisorError("whisper_blocked");
    const clean = text.trim();
    if (!clean) return;
    const ok = await this.publishSupervisorAction("whisper", clean);
    if (!ok) throw new SupervisorError("whisper_blocked");
  }

  // ── takeover ─────────────────────────────────────────────────────────────

  public async startTakeover(): Promise<void> {
    if (!this.room) {
      await this.connect();
    }
    const room = this.room;
    if (!room) throw new SupervisorError("not_connected");
    if (!this.getCanSpeak()) throw new SupervisorError("not_allowed");

    let publication: LocalTrackPublication | undefined;
    try {
      publication = await room.localParticipant.setMicrophoneEnabled(true, {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      });
    } catch (err) {
      if (isMicDenied(err)) throw new SupervisorError("mic_denied", (err as Error)?.message);
      throw new SupervisorError("connect_failed", (err as Error)?.message);
    }

    this.isPublishing = true;
    this.muted = false;
    const mediaTrack = publication?.track?.mediaStreamTrack;
    if (mediaTrack) this.startVuMeter(mediaTrack);
    // Publishing audio already signals a takeover to the worker; the packet makes it explicit.
    await this.publishSupervisorAction("takeover");
  }

  /** Hand the call back to the AI: microphone off + `resume`. */
  public async stopTakeover(): Promise<void> {
    if (!this.isPublishing) return;
    const room = this.room;
    this.stopPublishingLocally();
    if (room && this.getIsConnected()) {
      try {
        await room.localParticipant.setMicrophoneEnabled(false);
      } catch {
        // already off
      }
      // isPublishing is false now, so the packet is allowed
      await this.publishSupervisorAction("resume");
    }
  }

  public async setMuted(muted: boolean): Promise<void> {
    if (!this.isPublishing || !this.room || !this.lk) return;
    const pub = this.room.localParticipant.getTrackPublication(this.lk.Track.Source.Microphone);
    if (!pub) return;
    try {
      if (muted) await pub.mute();
      else await pub.unmute();
      this.muted = muted;
    } catch (err) {
      this.options.onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  }

  /** `end` packet, then leave the room. */
  public async endCall(): Promise<void> {
    if (this.room && this.getIsConnected()) {
      // the `end` packet must go out even during a takeover: stop publishing locally first
      this.stopPublishingLocally();
      await this.publishSupervisorAction("end");
    }
    this.disconnect();
  }

  // ── internals ────────────────────────────────────────────────────────────

  private setState(state: SupervisorConnectionState): void {
    if (this.state === state) return;
    this.state = state;
    this.options.onConnectionState?.(state);
  }

  private emitSupervisors(): void {
    this.options.onSupervisorsChanged?.(this.getOtherSupervisorCount());
  }

  private readonly handlers: Array<[string, AnyHandler]> = [];

  private bindRoomEvents(room: LiveKitRoom, lk: typeof import("livekit-client")): void {
    const { RoomEvent } = lk;
    const on = <A extends unknown[]>(event: string, fn: (...args: A) => void) => {
      (room as unknown as { on: (e: string, f: (...args: A) => void) => void }).on(event, fn);
      this.handlers.push([event, fn as unknown as AnyHandler]);
    };

    on<[RemoteTrack]>(RoomEvent.TrackSubscribed, (track) => this.attachAudio(track, lk));
    on<[RemoteTrack]>(RoomEvent.TrackUnsubscribed, (track) => this.detachAudio(track));
    on<[Uint8Array, Participant | undefined, unknown, string | undefined]>(
      RoomEvent.DataReceived,
      (payload, _participant, _kind, topic) => this.onData(payload, topic),
    );
    on(RoomEvent.AudioPlaybackStatusChanged, () =>
      this.options.onAudioPlaybackChanged?.(room.canPlaybackAudio),
    );
    on(RoomEvent.Reconnecting, () => this.setState("reconnecting"));
    on(RoomEvent.Reconnected, () => this.setState("connected"));
    on(RoomEvent.Disconnected, () => {
      if (!this.room) return;
      this.room = null;
      this.stopPublishingLocally();
      this.detachAllAudio();
      this.unbindRoom(room);
      this.setState("disconnected");
      this.state = "idle";
      this.options.onDisconnected?.();
    });
    on(RoomEvent.ParticipantConnected, () => this.emitSupervisors());
    on(RoomEvent.ParticipantDisconnected, () => this.emitSupervisors());
  }

  private unbindRoom(room: LiveKitRoom): void {
    const r = room as unknown as { off?: (e: string, f: AnyHandler) => void };
    for (const [event, fn] of this.handlers) r.off?.(event, fn);
    this.handlers.length = 0;
  }

  private onData(payload: Uint8Array, topic?: string): void {
    if (topic !== undefined && topic !== EVENTS_TOPIC) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(decode(payload));
    } catch {
      return;
    }
    if (
      !parsed ||
      typeof parsed !== "object" ||
      typeof (parsed as { type?: unknown }).type !== "string"
    ) {
      return;
    }
    this.options.onRoomEvent?.(parsed as SupervisorRoomEvent);
  }

  private attachAudio(track: RemoteTrack, lk: typeof import("livekit-client")): void {
    if (track.kind !== lk.Track.Kind.Audio) return;
    if (typeof document === "undefined") return;
    const el = track.attach();
    el.style.display = "none";
    el.setAttribute("data-rqeeb-supervisor-audio", track.sid ?? "");
    document.body.appendChild(el);
    const key = track.sid ?? String(this.audioElements.size);
    const list = this.audioElements.get(key) ?? [];
    list.push(el);
    this.audioElements.set(key, list);
  }

  private detachAudio(track: LiveKitTrack): void {
    const key = track.sid ?? "";
    const els = this.audioElements.get(key);
    try {
      track.detach().forEach((el) => el.remove());
    } catch {
      // track already detached
    }
    els?.forEach((el) => el.remove());
    this.audioElements.delete(key);
  }

  private detachAllAudio(): void {
    this.audioElements.forEach((els) => els.forEach((el) => el.remove()));
    this.audioElements.clear();
  }

  private stopPublishingLocally(): void {
    this.isPublishing = false;
    this.muted = false;
    this.stopVuMeter();
  }

  private startVuMeter(mediaTrack: MediaStreamTrack): void {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.audioContext = new AudioCtx();
      const stream = new MediaStream([mediaTrack]);
      this.vuSource = this.audioContext.createMediaStreamSource(stream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 64;
      this.vuSource.connect(this.analyser);
      const data = new Uint8Array(this.analyser.frequencyBinCount);
      const tick = () => {
        if (!this.analyser || !this.isPublishing) return;
        this.analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        this.options.onAudioLevel?.(this.muted ? 0 : Math.min(100, Math.round((avg / 128) * 100)));
        this.animFrameId = requestAnimationFrame(tick);
      };
      this.animFrameId = requestAnimationFrame(tick);
    } catch {
      // AudioContext unavailable or blocked: no meter, takeover still works
    }
  }

  private stopVuMeter(): void {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    try {
      this.vuSource?.disconnect();
    } catch {
      // already disconnected
    }
    this.vuSource = null;
    if (this.audioContext) {
      this.audioContext.close().catch(() => {});
      this.audioContext = null;
    }
    this.analyser = null;
    this.options.onAudioLevel?.(0);
  }
}
