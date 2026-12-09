import { api } from "@/lib/api";

export type VoicePlanKey = "starter" | "growth" | "scale";
export type AdminTenantStatus = "active" | "past_due" | "suspended" | "cancelled";

export interface AdminTenantSummary {
  tenant_id: string;
  client_id: number;
  client_name: string;
  plan: VoicePlanKey;
  status: AdminTenantStatus;
  suspension_source: "operations" | "billing" | null;
  minutes_used: number;
  minutes_included: number;
  period_end: string | null;
  paid_through: string | null;
  agents_count: number;
  keys_count: number;
}

export interface AdminTenantDetail extends AdminTenantSummary {
  period_start: string | null;
  minutes_left: number;
  overage_minutes: number;
  documents: { processing: number; ready: number; failed: number };
  support_checks: {
    tenant_active: boolean;
    has_active_key: boolean;
    has_active_agent: boolean;
    has_ready_document: boolean;
    minutes_remaining: boolean;
    last_push_delivered: boolean;
    allowed_domain_matches: boolean | null;
  };
  keys: Array<{
    id: number;
    kind: string;
    prefix: string;
    allowed_domains: string[];
    last_used_at: string | null;
    revoked_at: string | null;
  }>;
  agents: Array<{ agent_id: string; name: string; is_active: boolean; is_default: boolean }>;
  recent_calls: Array<{ id: string; started_at: string; seconds: number; outcome: string }>;
  last_push: { status: string; queued_at: string | null; delivered_at: string | null; attempts: number } | null;
}

export interface AdminPagination {
  total: number;
  count: number;
  per_page: number;
  current_page: number;
  total_pages: number;
}

export interface AdminTenantsPage {
  data: AdminTenantSummary[];
  pagination: AdminPagination;
}

export interface AdminHealth {
  outbox: { pending: number; failed: number; delayed: boolean; oldest_pending_age_sec?: number | null };
  scheduler: { last_run: Record<string, string | null>; stale: string[] };
  runtime: { ok?: boolean; error: string | null; widget_path?: string | null };
}

export interface AdminZohoConfig {
  configured: boolean;
  client_id?: string | null;
  redirect_uri?: string | null;
  frontend_redirect?: string | null;
  scopes?: string | null;
  secret_set: boolean;
}

export interface CreateCustomerInput {
  crm_client_id: number;
  name_ar?: string;
  name_en?: string;
  email: string;
  password: string;
  plan: VoicePlanKey;
  paid_through: string;
}

export const adminVoiceService = {
  async listTenants(params: { status?: string; plan?: string; keyword?: string; page?: number; per_page?: number }) {
    const res = await api.get<{ data: AdminTenantsPage }>("/admin/voice/tenants", { params });
    return res.data;
  },

  async getTenant(tenantId: string, domain?: string) {
    const res = await api.get<{ data: AdminTenantDetail }>(`/admin/voice/tenants/${encodeURIComponent(tenantId)}`, {
      params: domain ? { domain } : undefined,
    });
    return res.data;
  },

  async createCustomer(input: CreateCustomerInput) {
    const res = await api.post<{ data: AdminTenantDetail }>("/admin/customers", input);
    return res.data;
  },

  async resetCustomerPassword(clientId: number, password: string) {
    await api.post(`/admin/customers/${clientId}/password`, { password });
  },

  async updateTenantPlan(tenantId: string, plan: VoicePlanKey, paid_through: string) {
    const res = await api.post<{ data: AdminTenantDetail }>(`/admin/voice/tenants/${encodeURIComponent(tenantId)}/plan`, {
      plan,
      paid_through,
    });
    return res.data;
  },

  async updateTenantStatus(tenantId: string, status: "active" | "suspended", reason: string) {
    const res = await api.post<{ data: AdminTenantDetail }>(`/admin/voice/tenants/${encodeURIComponent(tenantId)}/status`, {
      status,
      reason,
    });
    return res.data;
  },

  async getHealth() {
    const res = await api.get<{ data: AdminHealth }>("/admin/voice/health");
    return res.data;
  },

  async getZohoApp() {
    const res = await api.get<{ data: AdminZohoConfig }>("/admin/voice/zoho");
    return res.data;
  },

  async updateZohoApp(input: {
    client_id: string;
    client_secret?: string;
    redirect_uri: string;
    frontend_redirect: string;
    scopes: string;
  }) {
    const res = await api.put<{ data: AdminZohoConfig }>("/admin/voice/zoho", input);
    return res.data;
  },
};
