import { formatCallDuration } from "@/lib/voice/format";
import { formatExportDateTime } from "@ahmedashrafgaber2018/ui";
import type { VoiceCallRow } from "@/types/voice";

/**
 * Escapes CSV cells and guards against formula injection:
 * If a cell begins with '=', '+', '-', or '@', prefix it with a single quote "'"
 */
export function sanitizeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '""';
  let str = String(value);

  // CSV formula injection guard
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }

  // Escape double quotes
  return `"${str.replace(/"/g, '""')}"`;
}

export function generateCallsCsv(calls: VoiceCallRow[]): string {
  const headers = [
    "Call ID",
    "Agent Name",
    "Source",
    "Started At",
    "Duration (Seconds)",
    "Duration (Formatted)",
    "Outcome",
    "Language",
    "Sentiment",
    "Intent",
    "Needs Follow-up",
    "Handled At",
  ];

  const rows = calls.map((call) => [
    sanitizeCsvCell(call.id),
    sanitizeCsvCell(call.agent_name),
    sanitizeCsvCell(call.source),
    sanitizeCsvCell(formatExportDateTime(call.started_at)),
    sanitizeCsvCell(call.seconds),
    sanitizeCsvCell(formatCallDuration(call.seconds)),
    sanitizeCsvCell(call.outcome),
    sanitizeCsvCell(call.language_detected || ""),
    sanitizeCsvCell(call.sentiment !== null ? call.sentiment : ""),
    sanitizeCsvCell(call.intent || ""),
    sanitizeCsvCell(call.needs_followup ? "Yes" : "No"),
    sanitizeCsvCell(formatExportDateTime(call.handled_at, { fallback: "" })),
  ]);

  const csvContent = [headers.map(sanitizeCsvCell).join(","), ...rows.map((r) => r.join(","))].join(
    "\r\n",
  );

  // Prepend UTF-8 BOM (\uFEFF) for Arabic characters in Microsoft Excel
  return `\uFEFF${csvContent}`;
}
