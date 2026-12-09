import { api } from "@/lib/api";
import { endpoints } from "@/lib/endpoints";
import { bool, num, pickArray, pickObject, str } from "@/lib/raw-response";
import type {
  VoiceConnector,
  VoiceGenerateParamsInput,
  VoiceHttpMethod,
  VoiceTool,
  VoiceToolAuth,
  VoiceToolInput,
  VoiceToolParam,
  VoiceToolParamType,
  VoiceToolTestInput,
  VoiceToolTestResult,
} from "@/types/voice";
import { assertSuccess } from "./errors";

function mapTool(raw: unknown): VoiceTool {
  const d = pickObject(raw);
  const paramsRaw = Array.isArray(d.params) ? d.params : [];
  const headersRaw =
    d.headers && typeof d.headers === "object" ? (d.headers as Record<string, unknown>) : {};
  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(headersRaw)) {
    headers[k] = String(v ?? "");
  }

  const authRaw = pickObject(d.auth);
  const authType = (str(authRaw, "type") ?? "none") as VoiceToolAuth["type"];
  let auth: VoiceToolAuth = { type: "none" };
  if (authType === "bearer") {
    auth = { type: "bearer", token: str(authRaw, "token") ?? "" };
  } else if (authType === "basic") {
    auth = {
      type: "basic",
      username: str(authRaw, "username") ?? "",
      password: str(authRaw, "password") ?? "",
    };
  } else if (authType === "api_key") {
    auth = {
      type: "api_key",
      header: str(authRaw, "header") ?? "",
      token: str(authRaw, "token") ?? "",
    };
  }

  return {
    tool_id: str(d, "tool_id", "id") ?? "",
    name: str(d, "name") ?? "",
    description: str(d, "description") ?? "",
    method: (str(d, "method") ?? "GET") as VoiceHttpMethod,
    url: str(d, "url") ?? "",
    headers,
    params: paramsRaw.map((p: unknown) => {
      const po = pickObject(p);
      return {
        name: str(po, "name") ?? "",
        type: (str(po, "type") ?? "string") as VoiceToolParamType,
        required: bool(po, "required") ?? false,
        description: str(po, "description") ?? "",
      };
    }),
    auth,
    is_active: bool(d, "is_active") ?? true,
    created_at: str(d, "created_at"),
    updated_at: str(d, "updated_at"),
  };
}

export async function fetchVoiceTools(): Promise<VoiceTool[]> {
  const raw = await api.get<unknown>(endpoints.voice.tools);
  return pickArray(raw).map(mapTool);
}

export async function fetchVoiceTool(idVal: string): Promise<VoiceTool> {
  const raw = await api.get<unknown>(endpoints.voice.tool(idVal));
  return mapTool(raw);
}

export async function createVoiceTool(input: VoiceToolInput): Promise<VoiceTool> {
  const raw = await api.post<unknown>(endpoints.voice.tools, input);
  assertSuccess(raw);
  return mapTool(raw);
}

export async function updateVoiceTool(
  idVal: string,
  input: Partial<VoiceToolInput>,
): Promise<VoiceTool> {
  const raw = await api.put<unknown>(endpoints.voice.tool(idVal), input);
  assertSuccess(raw);
  return mapTool(raw);
}

export async function deleteVoiceTool(idVal: string): Promise<void> {
  await api.delete<unknown>(endpoints.voice.tool(idVal));
}

export async function testVoiceTool(
  idVal: string,
  input: VoiceToolTestInput,
): Promise<VoiceToolTestResult> {
  const raw = await api.post<unknown>(endpoints.voice.toolTest(idVal), input);
  const d = pickObject(raw);
  return {
    status: num(d, "status") ?? 200,
    latency_ms: num(d, "latency_ms") ?? 0,
    body_preview: str(d, "body_preview") ?? "",
  };
}

export async function generateVoiceToolParams(
  input: VoiceGenerateParamsInput,
): Promise<VoiceToolParam[]> {
  const raw = await api.post<unknown>(endpoints.voice.toolsGenerateParams, input);
  return pickArray(raw).map((p) => {
    const po = pickObject(p);
    return {
      name: str(po, "name") ?? "",
      type: (str(po, "type") ?? "string") as VoiceToolParamType,
      required: bool(po, "required") ?? false,
      description: str(po, "description") ?? "",
    };
  });
}

export async function fetchVoiceConnectors(): Promise<VoiceConnector[]> {
  const raw = await api.get<unknown>(endpoints.voice.connectors);
  return pickArray(raw).map((c) => {
    const co = pickObject(c);
    const fieldsRaw = Array.isArray(co.fields) ? co.fields : [];
    const templateRaw = pickObject(co.tool_template);
    const paramsRaw = Array.isArray(templateRaw.params) ? templateRaw.params : [];

    return {
      key: str(co, "key") ?? "",
      name: str(co, "name") ?? "",
      description: str(co, "description") ?? "",
      logo_url: str(co, "logo_url") ?? null,
      category: (str(co, "category") ?? "pos") as VoiceConnector["category"],
      available: bool(co, "available") ?? true,
      unavailable_reason: str(co, "unavailable_reason") ?? null,
      requires: Array.isArray(co.requires) ? (co.requires as unknown[]).map(String) : [],
      fields: fieldsRaw.map((f: unknown) => {
        const fo = pickObject(f);
        const optionsRaw = Array.isArray(fo.options) ? fo.options : undefined;
        return {
          name: str(fo, "name") ?? "",
          label: str(fo, "label") ?? "",
          type: (str(fo, "type") ?? "text") as "text" | "secret" | "select",
          required: bool(fo, "required") ?? false,
          options: optionsRaw?.map((o: unknown) => {
            const oo = pickObject(o);
            return {
              value: str(oo, "value") ?? "",
              label: str(oo, "label") ?? "",
            };
          }),
        };
      }),
      tool_template: {
        name: str(templateRaw, "name") ?? "",
        description: str(templateRaw, "description") ?? "",
        method: (str(templateRaw, "method") ?? "GET") as VoiceHttpMethod,
        url: str(templateRaw, "url") ?? "",
        params: paramsRaw.map((p: unknown) => {
          const po = pickObject(p);
          return {
            name: str(po, "name") ?? "",
            type: (str(po, "type") ?? "string") as VoiceToolParamType,
            required: bool(po, "required") ?? false,
            description: str(po, "description") ?? "",
          };
        }),
        is_active: bool(templateRaw, "is_active") ?? true,
      },
    };
  });
}

/**
 * Install a pre-configured connector template as a Voice tool (§10).
 * Endpoint: POST /api/customer/voice/connectors/{key}/install
 */
export async function installVoiceConnector(
  key: string,
  fields: Record<string, unknown> = {},
): Promise<VoiceTool> {
  const res = await api.post<unknown>(endpoints.voice.connectorInstall(key), {
    fields,
  });
  return mapTool(res);
}
