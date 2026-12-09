"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Loader2, UserRound } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ahmedashrafgaber2018/ui";
import type { VoiceAssignee } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

const UNASSIGNED = "__unassigned__";

export interface AssigneeSelectProps {
  /** Current `assignee_id` of the call (`null`/`undefined` = nobody). */
  value: number | null | undefined;
  /** Dashboard users of the client (see `useVoiceAssignees`). */
  assignees: VoiceAssignee[];
  /** Called with the user id, or `null` to unassign. */
  onChange: (assigneeId: number | null) => void | Promise<void>;
  disabled?: boolean;
  isPending?: boolean;
  /** Narrow trigger for list rows. */
  compact?: boolean;
  /**
   * The team-member list could not be loaded (e.g. the user lacks the employees permission):
   * a muted note replaces the empty select so nobody wonders why it has no options.
   */
  unavailable?: boolean;
  className?: string;
}

/** Picks the person responsible for a follow-up (PUT /calls/{id} {assignee_id}). */
export function AssigneeSelect({
  value,
  assignees,
  onChange,
  disabled = false,
  isPending = false,
  compact = false,
  unavailable = false,
  className,
}: AssigneeSelectProps) {
  const { t } = useTranslation();
  const current = value != null ? String(value) : UNASSIGNED;
  const known = value != null && assignees.some((a) => a.id === value);

  if (unavailable) {
    return (
      <span
        className={cn("inline-flex items-center gap-1.5 text-xs text-muted-foreground", className)}
        data-testid="assignees-unavailable"
        title={t("voice.calls.detail.assigneesUnavailable", "Team members unavailable")}
      >
        <UserRound className="w-3.5 h-3.5 shrink-0" />
        {value != null
          ? t("voice.calls.detail.assigneeUnknown", "User #{{id}}", { id: value })
          : t("voice.calls.detail.assigneesUnavailable", "Team members unavailable")}
      </span>
    );
  }

  return (
    <Select
      value={current}
      onValueChange={(next) => {
        const id = next === UNASSIGNED ? null : Number(next);
        if (id === (value ?? null)) return;
        void onChange(id);
      }}
      disabled={disabled || isPending}
    >
      <SelectTrigger
        aria-label={t("voice.calls.detail.assignee", "Assigned to")}
        className={cn(
          "text-xs bg-background dark:bg-card border-border dark:border-border/70",
          compact ? "h-8 w-[150px]" : "h-9 w-full sm:w-[220px]",
          className,
        )}
      >
        {isPending ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
        ) : (
          <UserRound className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        )}
        <SelectValue placeholder={t("voice.calls.detail.unassigned", "Unassigned")} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={UNASSIGNED} className="text-xs">
          {t("voice.calls.detail.unassigned", "Unassigned")}
        </SelectItem>
        {!known && value != null && (
          <SelectItem value={String(value)} className="text-xs">
            {t("voice.calls.detail.assigneeUnknown", "User #{{id}}", { id: value })}
          </SelectItem>
        )}
        {assignees.map((a) => (
          <SelectItem key={a.id} value={String(a.id)} className="text-xs">
            {a.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Display name of an assignee id, for rows that only show the name. */
export function assigneeName(
  id: number | null | undefined,
  assignees: VoiceAssignee[],
): string | null {
  if (id == null) return null;
  return assignees.find((a) => a.id === id)?.name ?? `#${id}`;
}
