import type { VoiceCallOutcome } from "@/types/voice";

export type Tone = "ok" | "warn" | "danger" | "info" | "muted";

/**
 * Returns Tailwind classes for status chips and badges matching the platform design tokens.
 */
export function toneClasses(tone: Tone): string {
  switch (tone) {
    case "ok":
      return "bg-status-success/15 text-status-success border-status-success/30";
    case "warn":
      return "bg-status-warning/15 text-status-warning border-status-warning/30";
    case "danger":
      return "bg-status-danger/15 text-status-danger border-status-danger/30";
    case "info":
      return "bg-status-info/15 text-status-info border-status-info/30";
    case "muted":
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}

/**
 * Maps call outcomes to semantic status tones.
 */
export const OUTCOME_TONE: Record<VoiceCallOutcome, Tone> = {
  answered: "ok",
  abandoned: "warn",
  error: "danger",
  quota: "danger",
  suspended: "muted",
  handoff: "info",
};

/**
 * Consistent chart hex colors matching chips across lists and pie charts.
 */
export const OUTCOME_COLOR: Record<VoiceCallOutcome, string> = {
  answered: "#10b981", // emerald
  abandoned: "#f59e0b", // amber
  error: "#ef4444", // red
  quota: "#8b5cf6", // violet
  suspended: "#64748b", // slate
  handoff: "#06b6d4", // cyan
};
