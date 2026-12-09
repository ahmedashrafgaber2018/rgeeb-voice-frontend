import type { VoicePlan } from "@/types/voice";

export interface VoicePlanDetails {
  plan: VoicePlan;
  name: string;
  minutes: number;
  minutes_included: number;
  agents: number;
  documents: number;
  tools: number | null; // null represents unlimited
  priceSar: string;
  price_sar: string;
  overage_sar: string;
}

export const VOICE_PLANS: Record<VoicePlan, VoicePlanDetails> = {
  starter: {
    plan: "starter",
    name: "Starter",
    minutes: 300,
    minutes_included: 300,
    agents: 1,
    documents: 20,
    tools: 3,
    priceSar: "299.00",
    price_sar: "299.00",
    overage_sar: "1.20",
  },
  growth: {
    plan: "growth",
    name: "Growth",
    minutes: 1500,
    minutes_included: 1500,
    agents: 3,
    documents: 100,
    tools: 10,
    priceSar: "999.00",
    price_sar: "999.00",
    overage_sar: "0.90",
  },
  scale: {
    plan: "scale",
    name: "Scale",
    minutes: 6000,
    minutes_included: 6000,
    agents: 10,
    documents: 500,
    tools: null, // unlimited
    priceSar: "2999.00",
    price_sar: "2999.00",
    overage_sar: "0.70",
  },
  trial: {
    plan: "trial",
    name: "Trial",
    minutes: 30,
    minutes_included: 30,
    agents: 1,
    documents: 5,
    tools: 1,
    priceSar: "0.00",
    price_sar: "0.00",
    overage_sar: "0.00",
  },
};

export const PLAN_ORDER: Record<VoicePlan, number> = {
  trial: 0,
  starter: 1,
  growth: 2,
  scale: 3,
};
