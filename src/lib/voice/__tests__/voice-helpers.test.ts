import { describe, expect, it } from "vitest";
import { gaugeStatus, gaugeTone, projectMinutes } from "@/lib/voice/gaugeMath";
import {
  DEFAULT_INBOX_FILTERS,
  activeFilterCount,
  callAgeHours,
  computeInboxKpis,
  filterInbox,
  inboxPriority,
  inboxToCsv,
  isOverdue,
  sortInbox,
} from "@/lib/voice/inbox";
import { VOICE_LIVE_URL_MISSING, voiceErrorMessage } from "@/services/voice/errors";
import { isScheduledDowngradeDue } from "@/services/voice/tenantService";
import type { VoiceCallRow } from "@/types/voice";

function makeCall(overrides: Partial<VoiceCallRow> = {}): VoiceCallRow {
  return {
    id: "call-1",
    agent_id: "agent-1",
    agent_name: "Sara",
    source: "widget",
    started_at: "2026-12-09T10:00:00Z",
    seconds: 90,
    outcome: "answered",
    language_detected: "ar",
    sentiment: 0.1,
    intent: "booking",
    needs_followup: true,
    handled_at: null,
    summary: "Customer wants to book a table",
    action_items: [],
    caller_ref: "+966501234567",
    assignee_id: null,
    ...overrides,
  };
}

describe("Voice gaugeMath", () => {
  it("projects monthly minutes linearly based on elapsed days", () => {
    const projected = projectMinutes(
      {
        period_start: "2026-12-01T00:00:00Z",
        period_end: "2026-12-31T00:00:00Z",
        minutes_used: 150,
      },
      "2026-12-11T00:00:00Z", // 10 of 30 days elapsed
    );
    expect(projected).toBe(450);
  });

  it("classifies gaugeStatus thresholds accurately", () => {
    expect(gaugeStatus(50, 100, true)).toBe("ok");
    expect(gaugeStatus(75, 100, true)).toBe("warn");
    expect(gaugeStatus(95, 100, true)).toBe("danger");
    expect(gaugeStatus(120, 100, true)).toBe("overage");
    expect(gaugeStatus(120, 100, false)).toBe("exhausted");
    expect(gaugeStatus(0, 0, false)).toBe("exhausted");
    expect(gaugeStatus(0, 0, true)).toBe("overage");
  });

  it("maps gaugeStatus to UI tones", () => {
    expect(gaugeTone("ok")).toBe("ok");
    expect(gaugeTone("warn")).toBe("warn");
    expect(gaugeTone("danger")).toBe("danger");
    expect(gaugeTone("exhausted")).toBe("danger");
    expect(gaugeTone("overage")).toBe("info");
  });
});

describe("Voice inbox helpers", () => {
  const now = Date.parse("2026-12-09T12:00:00Z");

  it("computes call age and overdue flag (> 24h open)", () => {
    const recent = makeCall({ started_at: "2026-12-09T10:00:00Z" });
    const old = makeCall({ started_at: "2026-12-08T08:00:00Z" });
    const oldHandled = makeCall({
      started_at: "2026-12-08T08:00:00Z",
      handled_at: "2026-12-09T09:00:00Z",
    });

    expect(callAgeHours(recent, now)).toBe(2);
    expect(isOverdue(recent, now)).toBe(false);
    expect(isOverdue(old, now)).toBe(true);
    expect(isOverdue(oldHandled, now)).toBe(false);
  });

  it("assigns inboxPriority for urgent, high, normal, and handled calls", () => {
    expect(inboxPriority(makeCall({ sentiment: -0.6 }), now)).toBe("urgent");
    expect(inboxPriority(makeCall({ started_at: "2026-12-07T00:00:00Z" }), now)).toBe("urgent");
    expect(inboxPriority(makeCall({ action_items: ["Call back"] }), now)).toBe("high");
    expect(inboxPriority(makeCall({ started_at: "2026-12-09T06:00:00Z" }), now)).toBe("high");
    expect(inboxPriority(makeCall({ started_at: "2026-12-09T11:00:00Z" }), now)).toBe("normal");
    expect(
      inboxPriority(makeCall({ sentiment: -0.9, handled_at: "2026-12-09T11:30:00Z" }), now),
    ).toBe("normal");
  });

  it("sorts open calls by priority then oldest first", () => {
    const normal = makeCall({ id: "normal", started_at: "2026-12-09T11:00:00Z" });
    const urgent = makeCall({ id: "urgent", sentiment: -0.8, started_at: "2026-12-09T11:30:00Z" });
    const high = makeCall({
      id: "high",
      action_items: ["Refund"],
      started_at: "2026-12-09T10:00:00Z",
    });
    const sorted = sortInbox([normal, high, urgent], now);
    expect(sorted.map((c) => c.id)).toEqual(["urgent", "high", "normal"]);
  });

  it("filters by search, sentiment, intent, agent, and assignee", () => {
    const c1 = makeCall({ id: "1", sentiment: -0.7, intent: "complaint", assignee_id: 5 });
    const c2 = makeCall({ id: "2", sentiment: 0.8, intent: "booking", assignee_id: 9 });

    const res = filterInbox(
      [c1, c2],
      {
        ...DEFAULT_INBOX_FILTERS,
        sentiment: "negative",
        intent: "complaint",
        search: "table",
        onlyMineId: 5,
      },
      now,
    );
    expect(res.map((c) => c.id)).toEqual(["1"]);
    expect(
      activeFilterCount({ ...DEFAULT_INBOX_FILTERS, sentiment: "negative", intent: "complaint" }),
    ).toBe(2);
  });

  it("computes KPIs and exports CSV with header row", () => {
    const c1 = makeCall({ id: "1", started_at: "2026-12-08T08:00:00Z" });
    const c2 = makeCall({
      id: "2",
      started_at: "2026-12-09T09:00:00Z",
      handled_at: "2026-12-09T11:00:00Z",
    });
    const kpis = computeInboxKpis([c1, c2], now);
    expect(kpis.open).toBe(1);
    expect(kpis.overdue).toBe(1);
    expect(kpis.handledToday).toBe(1);
    expect(kpis.avgHandleHours).toBe(2);

    const csv = inboxToCsv([c1], () => "Ahmed");
    expect(csv.split("\n").length).toBeGreaterThanOrEqual(2);
    expect(csv).toContain("Ahmed");
  });
});

describe("Voice errors & downgrade helpers", () => {
  it("translates known error codes and validation envelopes", () => {
    const t = (key: string, fallback: string) => `${key}:${fallback}`;
    expect(voiceErrorMessage({ body: { message: "quota_exceeded" } }, t)).toBe(
      "voice.errors.quota_exceeded:quota_exceeded",
    );
    expect(voiceErrorMessage({ body: { message: VOICE_LIVE_URL_MISSING } }, t)).toContain(
      "voice.live.connectFailed",
    );
    expect(
      voiceErrorMessage({ body: { errors: { email: ["Invalid email"] } } }, t),
    ).toBe("Invalid email");
    expect(voiceErrorMessage(null, t)).toContain("errors.generic");
  });

  it("detects when a scheduled downgrade is due", () => {
    const now = new Date("2026-12-09T12:00:00Z");
    expect(
      isScheduledDowngradeDue(
        {
          scheduled_downgrade: {
            plan: "starter",
            from_plan: "growth",
            effective_at: "2026-12-09T10:00:00Z",
            scheduled_at: "2026-12-01T00:00:00Z",
          },
        },
        now,
      ),
    ).toBe(true);
    expect(
      isScheduledDowngradeDue(
        {
          scheduled_downgrade: {
            plan: "starter",
            from_plan: "growth",
            effective_at: "2026-12-15T00:00:00Z",
            scheduled_at: "2026-12-01T00:00:00Z",
          },
        },
        now,
      ),
    ).toBe(false);
    expect(isScheduledDowngradeDue({ scheduled_downgrade: null }, now)).toBe(false);
  });
});
