import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { CACHE_TIMES, POLL_INTERVALS, queryKeys } from "@/lib/queryKeys";
import {
  createVoiceAgent,
  createVoiceKey,
  createVoiceTool,
  deleteVoiceAgent,
  deleteVoiceDocument,
  deleteVoiceTool,
  fetchAgentTestToken,
  fetchAgentTemplates,
  fetchVoiceAgent,
  fetchVoiceAgents,
  fetchVoiceCall,
  fetchVoiceCalls,
  fetchVoiceConnectors,
  fetchVoiceDocuments,
  fetchVoiceTenant,
  fetchVoiceTool,
  fetchVoiceTools,
  fetchVoiceUsage,
  fetchWidgetSnippet,
  generateVoiceToolParams,
  markVoiceCallHandled,
  updateVoiceCall,
  scheduleVoiceDowngrade,
  cancelVoiceDowngrade,
  checkoutVoicePlan,
  revokeVoiceKey,
  searchVoiceDocuments,
  testVoiceTool,
  updateVoiceAgent,
  updateVoiceKey,
  updateVoiceTenant,
  updateVoiceTool,
  upgradeVoicePlan,
  uploadVoiceDocument,
  fetchVoiceNumbers,
  fetchAvailableVoiceNumbers,
  buyVoiceNumber,
  updateVoiceNumber,
  releaseVoiceNumber,
  startOutboundCall,
  installVoiceConnector,
  fetchVoiceCallLive,
} from "@/services/voiceService";
import type {
  OutboundCallPayload,
  VoiceAgentInput,
  VoiceCallsQuery,
  VoiceCreateKeyInput,
  VoiceGenerateParamsInput,
  VoiceTenantUpdate,
  VoiceToolInput,
  VoiceToolTestInput,
  VoiceUpdateKeyInput,
  VoiceUpgradeInput,
  VoiceCheckoutInput,
  VoiceCallUpdate,
  VoicePlan,
  VoiceAssignee,
  VoiceUsagePeriod,
} from "@/types/voice";

export function useVoiceTenant(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.voice.tenant(),
    queryFn: fetchVoiceTenant,
    staleTime: CACHE_TIMES.STANDARD,
    enabled: options?.enabled ?? true,
  });
}

export function useVoiceAgents(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.voice.agents(),
    queryFn: fetchVoiceAgents,
    staleTime: CACHE_TIMES.STANDARD,
    enabled: options?.enabled ?? true,
  });
}

export function useVoiceAgent(id: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.voice.agent(id),
    queryFn: () => fetchVoiceAgent(id),
    staleTime: CACHE_TIMES.STANDARD,
    enabled: !!id && (options?.enabled ?? true),
  });
}

export function useVoiceAgentTemplates(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.voice.templates(),
    queryFn: fetchAgentTemplates,
    staleTime: CACHE_TIMES.STANDARD,
    enabled: options?.enabled ?? true,
  });
}

export function useVoiceDocuments(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.voice.documents(),
    queryFn: fetchVoiceDocuments,
    staleTime: CACHE_TIMES.STANDARD,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data && data.some((d) => d.status === "processing")) {
        return POLL_INTERVALS.TRANSIENT;
      }
      return false;
    },
    enabled: options?.enabled ?? true,
  });
}

export function useVoiceTools(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.voice.tools(),
    queryFn: fetchVoiceTools,
    staleTime: CACHE_TIMES.STANDARD,
    enabled: options?.enabled ?? true,
  });
}

export function useVoiceTool(id: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.voice.tool(id),
    queryFn: () => fetchVoiceTool(id),
    staleTime: CACHE_TIMES.STANDARD,
    enabled: !!id && (options?.enabled ?? true),
  });
}

export function useVoiceCalls(
  query: VoiceCallsQuery = {},
  options?: {
    enabled?: boolean;
    refetchInterval?: number | false;
    refetchIntervalInBackground?: boolean;
  },
) {
  return useQuery({
    queryKey: queryKeys.voice.calls(query),
    queryFn: () => fetchVoiceCalls(query),
    staleTime: CACHE_TIMES.STANDARD,
    placeholderData: keepPreviousData,
    enabled: options?.enabled ?? true,
    refetchInterval: options?.refetchInterval ?? false,
    refetchIntervalInBackground: options?.refetchIntervalInBackground ?? false,
  });
}

export function useVoiceCall(id: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.voice.call(id),
    queryFn: () => fetchVoiceCall(id),
    staleTime: CACHE_TIMES.STANDARD,
    enabled: !!id && (options?.enabled ?? true),
  });
}

export function useVoiceCallLive(
  callId: string | null | undefined,
  options?: { enabled?: boolean; refetchInterval?: number | false },
) {
  return useQuery({
    queryKey: ["voice", "calls", callId, "live"],
    queryFn: () => fetchVoiceCallLive(callId!),
    staleTime: 0,
    gcTime: 0,
    refetchInterval: options?.refetchInterval ?? 3000,
    enabled: Boolean(callId) && (options?.enabled ?? true),
  });
}

export function useVoiceUsage(
  period?: VoiceUsagePeriod,
  options?: { enabled?: boolean; refetchInterval?: number | false },
) {
  return useQuery({
    queryKey: queryKeys.voice.usage(period),
    queryFn: () => fetchVoiceUsage(period),
    staleTime: CACHE_TIMES.LIVE_MONITOR,
    refetchInterval: options?.refetchInterval ?? false,
    enabled: options?.enabled ?? true,
  });
}

export function useWidgetSnippet(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.voice.snippet(),
    queryFn: fetchWidgetSnippet,
    staleTime: CACHE_TIMES.STANDARD,
    enabled: options?.enabled ?? true,
  });
}

export function useVoiceConnectors(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.voice.connectors(),
    queryFn: fetchVoiceConnectors,
    staleTime: CACHE_TIMES.STANDARD,
    enabled: options?.enabled ?? true,
  });
}

export function useVoiceNumbers(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.voice.numbers(),
    queryFn: fetchVoiceNumbers,
    staleTime: CACHE_TIMES.STANDARD,
    enabled: options?.enabled ?? true,
  });
}

export function useAvailableVoiceNumbers(country = "SA", options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.voice.availableNumbers(country),
    queryFn: () => fetchAvailableVoiceNumbers(country),
    staleTime: CACHE_TIMES.STANDARD,
    enabled: options?.enabled ?? true,
  });
}

/**
 * Voice mutations bundle wired with targeted cache invalidation.
 */
export function useVoiceMutations() {
  const qc = useQueryClient();

  // Tenant update
  const updateTenant = useMutation({
    mutationFn: (input: VoiceTenantUpdate) => updateVoiceTenant(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
    },
  });

  // Keys
  const createKey = useMutation({
    mutationFn: (input: VoiceCreateKeyInput) => createVoiceKey(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
    },
  });

  const updateKey = useMutation({
    mutationFn: ({ id, input }: { id: string; input: VoiceUpdateKeyInput }) =>
      updateVoiceKey(id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
    },
  });

  const revokeKey = useMutation({
    mutationFn: (id: string) => revokeVoiceKey(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
    },
  });

  // Agents
  const createAgent = useMutation({
    mutationFn: (input: VoiceAgentInput) => createVoiceAgent(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.agents() });
      qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
    },
  });

  const updateAgent = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<VoiceAgentInput> }) =>
      updateVoiceAgent(id, input),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.agents() });
      qc.invalidateQueries({ queryKey: queryKeys.voice.agent(vars.id) });
      qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
    },
  });

  const deleteAgent = useMutation({
    mutationFn: (id: string) => deleteVoiceAgent(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.agents() });
      qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
    },
  });

  // Documents
  const uploadDoc = useMutation({
    mutationFn: ({
      file,
      agentIds,
      onProgress,
      signal,
    }: {
      file: File;
      agentIds: string[];
      onProgress?: (pct: number) => void;
      signal?: AbortSignal;
    }) => uploadVoiceDocument(file, agentIds, onProgress, signal),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.documents() });
      qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
    },
  });

  const deleteDoc = useMutation({
    mutationFn: (id: string) => deleteVoiceDocument(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.documents() });
      qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
    },
  });

  const searchDocs = useMutation({
    mutationFn: (query: string) => searchVoiceDocuments(query),
  });

  // Tools
  const createTool = useMutation({
    mutationFn: (input: VoiceToolInput) => createVoiceTool(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.tools() });
    },
  });

  const updateTool = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<VoiceToolInput> }) =>
      updateVoiceTool(id, input),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.tools() });
      qc.invalidateQueries({ queryKey: queryKeys.voice.tool(vars.id) });
    },
  });

  const deleteTool = useMutation({
    mutationFn: (id: string) => deleteVoiceTool(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.tools() });
    },
  });

  const testTool = useMutation({
    mutationFn: ({ id, input }: { id: string; input: VoiceToolTestInput }) =>
      testVoiceTool(id, input),
  });

  const generateParams = useMutation({
    mutationFn: (input: VoiceGenerateParamsInput) => generateVoiceToolParams(input),
  });

  // Calls
  const markHandled = useMutation({
    mutationFn: (param: string | { callId: string; handled?: boolean }) => {
      if (typeof param === "string") {
        return markVoiceCallHandled(param);
      }
      return markVoiceCallHandled(param.callId, param.handled);
    },
    onSuccess: (updatedCall) => {
      // Optimistically update list queries
      type CallListCache = { items: Array<{ id: string; handled_at: string | null }> };
      qc.setQueriesData<CallListCache>({ queryKey: queryKeys.voice.all }, (old: CallListCache | undefined) => {
        if (!old || !Array.isArray(old.items)) return old;
        return {
          ...old,
          items: old.items.map((c: CallListCache["items"][number]) =>
            c.id === updatedCall.id ? { ...c, handled_at: updatedCall.handled_at } : c,
          ),
        };
      });
      qc.invalidateQueries({ queryKey: queryKeys.voice.calls() });
      qc.invalidateQueries({ queryKey: queryKeys.voice.call(updatedCall.id) });
    },
  });

  // Calls: assignment / handled in one PUT (at least one field)
  const updateCall = useMutation({
    mutationFn: ({ callId, input }: { callId: string; input: VoiceCallUpdate }) =>
      updateVoiceCall(callId, input),
    onSuccess: (updatedCall) => {
      type CallUpdateCache = {
        items: Array<{ id: string; handled_at: string | null; assignee_id?: number | null }>;
      };
      qc.setQueriesData<CallUpdateCache>({ queryKey: queryKeys.voice.all }, (old: CallUpdateCache | undefined) => {
        if (!old || !Array.isArray(old.items)) return old;
        return {
          ...old,
          items: old.items.map((c: CallUpdateCache["items"][number]) =>
            c.id === updatedCall.id
              ? { ...c, handled_at: updatedCall.handled_at, assignee_id: updatedCall.assignee_id }
              : c,
          ),
        };
      });
      qc.invalidateQueries({ queryKey: queryKeys.voice.calls() });
      qc.invalidateQueries({ queryKey: queryKeys.voice.call(updatedCall.id) });
    },
  });

  // Billing: scheduled lower plan (§8) — tenant carries `scheduled_downgrade`
  const scheduleDowngrade = useMutation({
    mutationFn: (plan: VoicePlan) => scheduleVoiceDowngrade(plan),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
    },
  });

  const cancelDowngrade = useMutation({
    mutationFn: () => cancelVoiceDowngrade(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
    },
  });

  const checkout = useMutation({
    mutationFn: (input: VoiceCheckoutInput) => checkoutVoicePlan(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
      qc.invalidateQueries({ queryKey: queryKeys.voice.usage() });
    },
  });

  // Billing / Upgrade
  const upgrade = useMutation({
    mutationFn: (input: VoiceUpgradeInput) => upgradeVoicePlan(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.tenant() });
      qc.invalidateQueries({ queryKey: queryKeys.voice.usage() });
    },
  });

  // Phone numbers (P2)
  const buyNumber = useMutation({
    mutationFn: (payload: { e164: string; agent_id?: string }) => buyVoiceNumber(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.numbers() });
      qc.invalidateQueries({ queryKey: queryKeys.voice.availableNumbers("SA") });
    },
  });

  const updateNumber = useMutation({
    mutationFn: ({ id, agent_id }: { id: string; agent_id?: string | null }) =>
      updateVoiceNumber(id, { agent_id }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.numbers() });
    },
  });

  const releaseNumber = useMutation({
    mutationFn: (id: string) => releaseVoiceNumber(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.numbers() });
      qc.invalidateQueries({ queryKey: queryKeys.voice.availableNumbers("SA") });
    },
  });

  // Outbound calls (P2)
  const outboundCall = useMutation({
    mutationFn: (payload: OutboundCallPayload) => startOutboundCall(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.calls() });
    },
  });

  const getTestToken = useMutation({
    mutationFn: (agentId: string) => fetchAgentTestToken(agentId),
  });

  const installConnector = useMutation({
    mutationFn: ({ key, fields }: { key: string; fields?: Record<string, unknown> }) =>
      installVoiceConnector(key, fields),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.voice.tools() });
      qc.invalidateQueries({ queryKey: queryKeys.voice.connectors() });
    },
  });

  return {
    updateTenant,
    createKey,
    updateKey,
    revokeKey,
    createAgent,
    updateAgent,
    deleteAgent,
    uploadDoc,
    uploadDocument: uploadDoc,
    deleteDoc,
    deleteDocument: deleteDoc,
    searchDocs,
    createTool,
    updateTool,
    deleteTool,
    testTool,
    generateParams,
    markHandled,
    upgrade,
    getTestToken,
    buyNumber,
    updateNumber,
    releaseNumber,
    outboundCall,
    startOutboundCall: outboundCall,
    installConnector,
    updateCall,
    scheduleDowngrade,
    cancelDowngrade,
    checkout,
  };
}

/**
 * Standalone Voice API has no users-list endpoint; offer the signed-in user
 * (`GET /api/profile` → `id`) as the available assignee for `PUT /calls/{id} {assignee_id}`.
 */
export function useVoiceAssignees(options?: { enabled?: boolean }) {
  const { user } = useAuth();
  return useQuery({
    queryKey: [...queryKeys.voice.assignees(), user?.id ?? null],
    queryFn: async (): Promise<VoiceAssignee[]> => {
      if (!user) return [];
      return [{ id: user.id, name: user.name, email: user.email }];
    },
    staleTime: CACHE_TIMES.STANDARD,
    enabled: (options?.enabled ?? true) && Boolean(user),
    retry: false,
  });
}
