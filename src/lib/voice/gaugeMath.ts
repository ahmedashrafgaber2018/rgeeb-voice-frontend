import type { Tone } from "@/components/voice/tones";
import type { VoiceUsage } from "@/types/voice";

export type GaugeStatus = "ok" | "warn" | "danger" | "overage" | "exhausted";

export function projectMinutes(
  usage: Pick<VoiceUsage, "period_start" | "period_end" | "minutes_used">,
  nowInput?: Date | string,
): number {
  const now = nowInput ? new Date(nowInput) : new Date();
  const start = new Date(usage.period_start);
  const end = new Date(usage.period_end);

  const msPerDay = 1000 * 60 * 60 * 24;
  const totalDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / msPerDay));
  const elapsedDays = Math.max(
    1,
    Math.min(totalDays, Math.ceil((now.getTime() - start.getTime()) / msPerDay)),
  );

  const projected = Math.round((usage.minutes_used / elapsedDays) * totalDays);
  return Math.max(usage.minutes_used, projected);
}

export function gaugeStatus(used: number, included: number, overageAllowed: boolean): GaugeStatus {
  if (included <= 0) {
    return overageAllowed ? "overage" : "exhausted";
  }

  const ratio = used / included;

  if (ratio > 1) {
    return overageAllowed ? "overage" : "exhausted";
  }
  if (ratio >= 0.9) {
    return "danger";
  }
  if (ratio >= 0.7) {
    return "warn";
  }
  return "ok";
}

export function gaugeTone(status: GaugeStatus): Tone {
  switch (status) {
    case "ok":
      return "ok";
    case "warn":
      return "warn";
    case "danger":
    case "exhausted":
      return "danger";
    case "overage":
      return "info";
    default:
      return "muted";
  }
}
