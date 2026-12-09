/**
 * Pure helpers for the Voice Follow-up Inbox: priority, age, filtering, sorting,
 * KPIs and CSV export. No React / DOM dependencies so they are trivially testable.
 */
import type { VoiceCallRow } from "@/types/voice";
import { voiceLocale } from "@/lib/voice/format";

export type InboxPriority = "urgent" | "high" | "normal";
export type InboxSentimentFilter = "all" | "negative" | "neutral" | "positive";
export type InboxPeriodFilter = "all" | "today" | "7d" | "30d";

export interface InboxFilters {
  intent: string; // "all" or an intent value
  sentiment: InboxSentimentFilter;
  agentId: string; // "all" or an agent id
  period: InboxPeriodFilter;
}

export const DEFAULT_INBOX_FILTERS: InboxFilters = {
  intent: "all",
  sentiment: "all",
  agentId: "all",
  period: "all",
};

/** A follow-up waiting longer than this is considered overdue. */
export const INBOX_OVERDUE_HOURS = 24;

const HOUR_MS = 3600 * 1000;

function toMs(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime();
  return Number.isFinite(ms) ? ms : null;
}

/** Hours since the call started (0 when the date is missing/invalid). */
export function callAgeHours(call: VoiceCallRow, now: number = Date.now()): number {
  const started = toMs(call.started_at);
  if (started === null) return 0;
  return Math.max(0, (now - started) / HOUR_MS);
}

export function isOverdue(call: VoiceCallRow, now: number = Date.now()): boolean {
  return !call.handled_at && callAgeHours(call, now) >= INBOX_OVERDUE_HOURS;
}

/**
 * Priority of an open follow-up:
 * - urgent: negative customer sentiment, or waiting past the overdue threshold
 * - high:   has action items, or waiting more than 4 hours
 * - normal: everything else
 */
export function inboxPriority(call: VoiceCallRow, now: number = Date.now()): InboxPriority {
  if (call.handled_at) return "normal";
  const sentiment = call.sentiment;
  if ((sentiment !== null && sentiment !== undefined && sentiment < -0.3) || isOverdue(call, now)) {
    return "urgent";
  }
  if ((call.action_items?.length ?? 0) > 0 || callAgeHours(call, now) >= 4) return "high";
  return "normal";
}

const PRIORITY_WEIGHT: Record<InboxPriority, number> = { urgent: 0, high: 1, normal: 2 };

/**
 * Open items: most urgent first, then the oldest (waiting longest) first.
 * Handled items: most recently handled first.
 */
export function sortInbox(calls: VoiceCallRow[], now: number = Date.now()): VoiceCallRow[] {
  return [...calls].sort((a, b) => {
    if (a.handled_at && b.handled_at) {
      return (toMs(b.handled_at) ?? 0) - (toMs(a.handled_at) ?? 0);
    }
    const pa = PRIORITY_WEIGHT[inboxPriority(a, now)];
    const pb = PRIORITY_WEIGHT[inboxPriority(b, now)];
    if (pa !== pb) return pa - pb;
    return (toMs(a.started_at) ?? 0) - (toMs(b.started_at) ?? 0);
  });
}

function sentimentBucket(value: number | null | undefined): Exclude<InboxSentimentFilter, "all"> {
  if (value === null || value === undefined) return "neutral";
  if (value > 0.3) return "positive";
  if (value < -0.3) return "negative";
  return "neutral";
}

function periodStart(period: InboxPeriodFilter, now: number): number | null {
  if (period === "all") return null;
  if (period === "today") {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }
  const days = period === "7d" ? 7 : 30;
  return now - days * 24 * HOUR_MS;
}

export interface InboxQuery extends InboxFilters {
  search: string;
  onlyMineId: number | null; // when set, keep only calls assigned to this user
}

export function filterInbox(
  calls: VoiceCallRow[],
  q: InboxQuery,
  now: number = Date.now(),
): VoiceCallRow[] {
  const term = q.search.trim().toLowerCase();
  const since = periodStart(q.period, now);
  return calls.filter((c) => {
    if (q.onlyMineId !== null && c.assignee_id !== q.onlyMineId) return false;
    if (q.intent !== "all" && (c.intent ?? "") !== q.intent) return false;
    if (q.agentId !== "all" && c.agent_id !== q.agentId) return false;
    if (q.sentiment !== "all" && sentimentBucket(c.sentiment) !== q.sentiment) return false;
    if (since !== null && (toMs(c.started_at) ?? 0) < since) return false;
    if (!term) return true;
    return (
      Boolean(c.summary?.toLowerCase().includes(term)) ||
      Boolean(c.intent?.toLowerCase().includes(term)) ||
      Boolean(c.agent_name?.toLowerCase().includes(term)) ||
      Boolean(c.caller_ref?.toLowerCase().includes(term))
    );
  });
}

export function activeFilterCount(f: InboxFilters): number {
  return (Object.keys(DEFAULT_INBOX_FILTERS) as (keyof InboxFilters)[]).filter(
    (k) => f[k] !== DEFAULT_INBOX_FILTERS[k],
  ).length;
}

/** Distinct, sorted option lists for the filter dropdowns. */
export function inboxFilterOptions(calls: VoiceCallRow[]) {
  const intents = new Set<string>();
  const agents = new Map<string, string>();
  for (const c of calls) {
    if (c.intent) intents.add(c.intent);
    if (c.agent_id) agents.set(c.agent_id, c.agent_name || c.agent_id);
  }
  return {
    intents: Array.from(intents).sort((a, b) => a.localeCompare(b)),
    agents: Array.from(agents, ([id, name]) => ({ id, name })).sort((a, b) =>
      a.name.localeCompare(b.name),
    ),
  };
}

export interface InboxKpis {
  open: number;
  overdue: number;
  urgent: number;
  handledToday: number;
  /** Average hours between call start and handling, over handled calls; null when none. */
  avgHandleHours: number | null;
}

export function computeInboxKpis(calls: VoiceCallRow[], now: number = Date.now()): InboxKpis {
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  let open = 0;
  let overdue = 0;
  let urgent = 0;
  let handledToday = 0;
  let handleSum = 0;
  let handleCount = 0;

  for (const c of calls) {
    const handled = toMs(c.handled_at);
    if (handled === null) {
      open++;
      if (isOverdue(c, now)) overdue++;
      if (inboxPriority(c, now) === "urgent") urgent++;
      continue;
    }
    if (handled >= startOfDay.getTime()) handledToday++;
    const started = toMs(c.started_at);
    if (started !== null && handled >= started) {
      handleSum += (handled - started) / HOUR_MS;
      handleCount++;
    }
  }

  return {
    open,
    overdue,
    urgent,
    handledToday,
    avgHandleHours: handleCount > 0 ? Math.round((handleSum / handleCount) * 10) / 10 : null,
  };
}

/** Localized "x minutes/hours/days ago". */
export function formatRelativeAge(
  iso: string | null | undefined,
  locale = "en",
  now: number = Date.now(),
): string {
  const ms = toMs(iso);
  if (ms === null) return "—";
  const diffSec = Math.round((ms - now) / 1000);
  const abs = Math.abs(diffSec);
  const rtf = new Intl.RelativeTimeFormat(voiceLocale(locale), { numeric: "auto" });
  if (abs < 60) return rtf.format(diffSec, "second");
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), "hour");
  return rtf.format(Math.round(diffSec / 86400), "day");
}

/** Initials for an avatar fallback (supports Arabic names). */
export function initialsOf(name: string | null | undefined): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = Array.from(parts[0])[0] ?? "";
  const last = parts.length > 1 ? (Array.from(parts[parts.length - 1])[0] ?? "") : "";
  return (first + last).toUpperCase();
}

function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value);
  // Neutralise spreadsheet formula injection.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function inboxToCsv(
  calls: VoiceCallRow[],
  assigneeLabel: (id: number | null | undefined) => string,
): string {
  const header = [
    "call_id",
    "started_at",
    "agent",
    "intent",
    "sentiment",
    "caller",
    "duration_seconds",
    "assignee",
    "status",
    "summary",
  ];
  const rows = calls.map((c) =>
    [
      c.id,
      c.started_at,
      c.agent_name,
      c.intent ?? "",
      c.sentiment ?? "",
      c.caller_ref ?? "",
      c.seconds,
      assigneeLabel(c.assignee_id),
      c.handled_at ? "handled" : "open",
      c.summary ?? "",
    ]
      .map(csvCell)
      .join(","),
  );
  return [header.join(","), ...rows].join("\n");
}
