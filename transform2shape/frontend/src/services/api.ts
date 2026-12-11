import type {
  GenerateRequest,
  GenerateResponse,
  HistoryItem,
  JobStatusResponse,
  ModelMetadata,
  SystemCapabilities,
  UploadImageResponse,
} from "../types/generation";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const USER_SESSION_KEY = "transform2shape-user";
const AUTH_EXPIRED_EVENT = "transform2shape-auth-expired";

function getStoredAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(USER_SESSION_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { token?: unknown; user?: { id?: unknown; email?: unknown } } | null;
    if (
      parsed &&
      typeof parsed.token === "string" &&
      parsed.token.trim() &&
      parsed.token !== "demo-session" &&
      parsed.user &&
      typeof parsed.user.id === "string" &&
      typeof parsed.user.email === "string"
    ) {
      return parsed.token;
    }
  } catch {
    // ignore invalid JSON
  }
  return null;
}

function getAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = getStoredAuthToken();
  const headers: Record<string, string> = { ...(extra || {}) };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export function resolveApiUrl(path: string | null | undefined, includeAuthToken = true): string {
  if (!path) return "";
  const resolved =
    path.startsWith("http://") || path.startsWith("https://")
      ? path
      : `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
  if (!includeAuthToken) return resolved;
  const token = getStoredAuthToken();
  if (!token) return resolved;
  if (!resolved.includes("/api/")) return resolved;
  if (/[?&]token=/.test(resolved)) return resolved;
  const separator = resolved.includes("?") ? "&" : "?";
  return `${resolved}${separator}token=${encodeURIComponent(token)}`;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    if (res.status === 401 && typeof window !== "undefined") {
      window.localStorage.removeItem(USER_SESSION_KEY);
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      message = err.message || err.detail || message;
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export async function getCapabilities(): Promise<SystemCapabilities> {
  const res = await fetch(`${API_BASE}/api/capabilities`);
  return handleResponse<SystemCapabilities>(res);
}

export async function uploadImage(file: File): Promise<UploadImageResponse> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_BASE}/api/upload`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: form,
  });
  return handleResponse<UploadImageResponse>(res);
}

export async function previewPreprocess(
  imageId: string,
  removeBackground: boolean
): Promise<{ image_id: string; processed_preview_url: string; warning: string | null }> {
  const res = await fetch(
    `${API_BASE}/api/uploads/${imageId}/preview-preprocess?remove_background=${removeBackground}`,
    { method: "POST", headers: getAuthHeaders() }
  );
  return handleResponse(res);
}

export async function startGeneration(payload: GenerateRequest): Promise<GenerateResponse> {
  const res = await fetch(`${API_BASE}/api/generate`, {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  return handleResponse<GenerateResponse>(res);
}

export async function getJobStatus(jobId: string): Promise<JobStatusResponse> {
  const res = await fetch(`${API_BASE}/api/status/${jobId}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<JobStatusResponse>(res);
}

export async function getModelMetadata(modelId: string): Promise<ModelMetadata> {
  const res = await fetch(`${API_BASE}/api/models/${modelId}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<ModelMetadata>(res);
}

export async function getModelHistory(): Promise<{ items: HistoryItem[]; total: number }> {
  const res = await fetch(`${API_BASE}/api/models/history`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<{ items: HistoryItem[]; total: number }>(res);
}

export async function deleteModel(modelId: string): Promise<{ deleted: boolean; model_id: string }> {
  const res = await fetch(`${API_BASE}/api/models/${modelId}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  return handleResponse(res);
}

export function getExportUrl(
  modelId: string,
  format: "glb" | "obj" | "stl",
  scaleMm?: number,
): string {
  const params = new URLSearchParams();
  if (format === "stl" && scaleMm && scaleMm > 0) {
    params.set("scale_mm", String(scaleMm));
  }
  const token = getStoredAuthToken();
  if (token) {
    params.set("token", token);
  }
  const query = params.toString();
  const base = `${API_BASE}/api/export/${modelId}/${format}`;
  return query ? `${base}?${query}` : base;
}
