import { api, ApiError, API_BASE_URL, getAuthToken } from "@/lib/api";
import { endpoints } from "@/lib/endpoints";
import { id, num, pickArray, pickObject, str } from "@/lib/raw-response";
import type { VoiceDocument, VoiceDocumentStatus, VoiceSearchHit } from "@/types/voice";

function mapDocument(raw: unknown): VoiceDocument {
  const d = pickObject(raw);
  const agentIds = Array.isArray(d.agent_ids) ? (d.agent_ids as unknown[]).map(String) : [];
  return {
    id: String(id(d) ?? str(d, "document_id") ?? ""),
    filename: str(d, "filename", "name") ?? "document",
    mime: str(d, "mime", "type") ?? "application/pdf",
    bytes: num(d, "bytes", "size") ?? 0,
    chunks: num(d, "chunks") ?? 0,
    status: (str(d, "status") ?? "processing") as VoiceDocumentStatus,
    agent_ids: agentIds,
    created_at: str(d, "created_at") ?? new Date().toISOString(),
    error: str(d, "error") ?? null,
  };
}

export async function fetchVoiceDocuments(): Promise<VoiceDocument[]> {
  const raw = await api.get<unknown>(endpoints.voice.documents);
  return pickArray(raw).map(mapDocument);
}

export async function uploadVoiceDocument(
  file: File,
  agentIds: string[],
  onProgress?: (pct: number) => void,
  signal?: AbortSignal,
): Promise<VoiceDocument> {
  const formData = new FormData();
  formData.append("file", file);
  for (const aid of agentIds) {
    formData.append("agent_ids[]", aid);
  }

  return new Promise<VoiceDocument>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const url = `${API_BASE_URL}${endpoints.voice.documents}`;

    xhr.open("POST", url, true);
    xhr.responseType = "json";

    const token = getAuthToken();
    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    }
    xhr.setRequestHeader("Accept", "application/json");

    if (signal) {
      signal.addEventListener("abort", () => {
        xhr.abort();
        reject(new DOMException("Aborted", "AbortError"));
      });
    }

    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.round((event.loaded / event.total) * 100);
          onProgress(percent);
        }
      };
    }

    xhr.onload = () => {
      const status = xhr.status;
      const resp = xhr.response;
      if (status >= 200 && status < 300) {
        resolve(mapDocument(resp));
      } else {
        const errorMsg = resp?.message || resp?.error || `Upload failed with status ${status}`;
        reject(new ApiError(status, errorMsg, resp));
      }
    };

    xhr.onerror = () => {
      reject(new ApiError(0, "Network error during upload", null));
    };

    xhr.send(formData);
  });
}

export async function deleteVoiceDocument(idVal: string): Promise<void> {
  await api.delete<unknown>(endpoints.voice.document(idVal));
}

export async function searchVoiceDocuments(query: string): Promise<VoiceSearchHit[]> {
  const raw = await api.post<unknown>(endpoints.voice.documentsSearch, {
    query,
  });
  return pickArray(raw).map((item) => {
    const d = pickObject(item);
    return {
      document_id: str(d, "document_id", "id") ?? "",
      filename: str(d, "filename", "name") ?? "",
      score: num(d, "score") ?? 0,
      snippet: str(d, "snippet") ?? "",
    };
  });
}
