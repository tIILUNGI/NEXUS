import { mockApi, mockReportBlob } from "./mock";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:8000/api/v1";

const DEMO_MODE =
  process.env.NEXT_PUBLIC_DEMO_MODE === "true" ||
  (typeof window !== "undefined" &&
    !["localhost", "127.0.0.1"].includes(window.location.hostname) &&
    API_BASE.includes("localhost"));

export type User = {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
};

export type TokenResponse = {
  access_token: string;
  refresh_token: string;
  token_type: string;
};

export type MessageResponse = {
  message: string;
  detail?: string | null;
};

export type SystemStatus = {
  app: string;
  environment: string;
  llm_configured: boolean;
  email_configured: boolean;
  database?: string;
};

export type AgentInfo = {
  agent_type: string;
  name: string;
  specialization: string;
};

export type Research = {
  id: string;
  title: string;
  research_question: string;
  domain: string | null;
  objectives: string[] | null;
  desired_output: string | null;
  scope: string | null;
  status: string;
  current_stage: string;
  progress: number;
  error_message: string | null;
  created_at: string;
  updated_at: string;
};

export type ResearchPlan = {
  id: string;
  project_id: string;
  version: number;
  summary: string;
  steps: Array<Record<string, unknown>>;
  status: string;
  created_at: string;
};

export type ResearchTask = {
  id: string;
  project_id: string;
  name: string;
  description: string;
  agent_type: string;
  status: string;
  depends_on: unknown[] | null;
  expected_output: string | null;
  result: Record<string, unknown> | null;
  order_index: number;
  created_at: string;
  updated_at: string;
};

export type AgentExecution = {
  id: string;
  project_id: string;
  task_id: string | null;
  agent_type: string;
  status: string;
  progress: number;
  message: string | null;
  output_payload: Record<string, unknown> | null;
  error_message: string | null;
  started_at: string | null;
  finished_at: string | null;
  created_at: string;
};

export type Source = {
  id: string;
  title: string;
  authors: unknown[] | null;
  year: number | null;
  doi: string | null;
  url: string | null;
  venue: string | null;
  abstract: string | null;
  provider: string;
  created_at: string;
};

export type Evidence = {
  id: string;
  claim_id: string | null;
  source_id: string | null;
  excerpt: string;
  location: string | null;
  verification_status: string;
  notes: string | null;
  created_at: string;
  source?: Source | null;
};

export type Hypothesis = {
  id: string;
  description: string;
  rationale: string | null;
  supporting_evidence_ids: unknown[] | null;
  contradicting_evidence_ids: unknown[] | null;
  variables: unknown[] | null;
  validation_method: string | null;
  status: string;
  created_at: string;
};

export type Approval = {
  id: string;
  project_id: string;
  operation: string;
  status: string;
  requested_payload: Record<string, unknown> | null;
  decision_reason: string | null;
  decided_at: string | null;
  created_at: string;
};

export type Report = {
  id: string;
  project_id: string;
  version: number;
  title: string;
  content: Record<string, unknown>;
  created_at: string;
};

export type ResearchDetail = Research & {
  plans: ResearchPlan[];
  tasks: ResearchTask[];
  executions: AgentExecution[];
  sources: Source[];
  evidence: Evidence[];
  hypotheses: Hypothesis[];
  approvals: Approval[];
  reports: Report[];
};

export type ResearchCreate = {
  research_question: string;
  title?: string;
  domain?: string;
  objectives?: string[];
  desired_output?: string;
  scope?: string;
};

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
    this.detail = detail;
  }
}

function getToken(key: "access_token" | "refresh_token") {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(key);
}

function setTokens(tokens: TokenResponse) {
  localStorage.setItem("access_token", tokens.access_token);
  localStorage.setItem("refresh_token", tokens.refresh_token);
}

function clearTokens() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
}

async function parseError(res: Response): Promise<ApiError> {
  try {
    const data = await res.json();
    const detail =
      typeof data.detail === "string"
        ? data.detail
        : Array.isArray(data.detail)
          ? data.detail.map((d: { msg?: string }) => d.msg).filter(Boolean).join(", ")
          : data.message || res.statusText;
    return new ApiError(res.status, detail || "Request failed");
  } catch {
    return new ApiError(res.status, res.statusText || "Request failed");
  }
}

async function refreshAccessToken(): Promise<boolean> {
  const refresh = getToken("refresh_token");
  if (!refresh) return false;
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refresh }),
    });
    if (!res.ok) {
      clearTokens();
      return false;
    }
    const tokens = (await res.json()) as TokenResponse;
    setTokens(tokens);
    return true;
  } catch {
    clearTokens();
    return false;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  auth = true,
): Promise<T> {
  if (DEMO_MODE) {
    try {
      return await mockApi<T>(path, options);
    } catch (e: any) {
      if (e && typeof e.status === "number") throw new ApiError(e.status, e.detail || e.message || "Request failed");
      throw e;
    }
  }

  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (auth) {
    const token = getToken("access_token");
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  let res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (res.status === 401 && auth) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      const retryHeaders = new Headers(options.headers || {});
      if (!retryHeaders.has("Content-Type") && options.body) {
        retryHeaders.set("Content-Type", "application/json");
      }
      const token = getToken("access_token");
      if (token) retryHeaders.set("Authorization", `Bearer ${token}`);
      res = await fetch(`${API_BASE}${path}`, { ...options, headers: retryHeaders });
    }
  }

  if (!res.ok) throw await parseError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export async function register(email: string, full_name: string, password: string) {
  const tokens = await apiFetch<TokenResponse>(
    "/auth/register",
    { method: "POST", body: JSON.stringify({ email, full_name, password }) },
    false,
  );
  setTokens(tokens);
  return tokens;
}

export async function login(email: string, password: string) {
  const tokens = await apiFetch<TokenResponse>(
    "/auth/login",
    { method: "POST", body: JSON.stringify({ email, password }) },
    false,
  );
  setTokens(tokens);
  return tokens;
}

export async function logout() {
  try {
    await apiFetch<MessageResponse>("/auth/logout", { method: "POST" });
  } finally {
    clearTokens();
  }
}

export async function forgotPassword(email: string) {
  return apiFetch<MessageResponse>(
    "/auth/forgot-password",
    { method: "POST", body: JSON.stringify({ email }) },
    false,
  );
}

export async function resetPassword(token: string, new_password: string) {
  return apiFetch<MessageResponse>(
    "/auth/reset-password",
    { method: "POST", body: JSON.stringify({ token, new_password }) },
    false,
  );
}

export async function me() {
  return apiFetch<User>("/users/me");
}

export type ProfileUpdate = {
  full_name?: string;
  current_password?: string;
  new_password?: string;
};

export async function updateProfile(payload: ProfileUpdate) {
  return apiFetch<User>("/users/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function listResearch() {
  return apiFetch<Research[]>("/research");
}

export async function createResearch(payload: ResearchCreate) {
  return apiFetch<Research>("/research", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getResearch(id: string) {
  return apiFetch<ResearchDetail>(`/research/${id}`);
}

export type ResearchUpdate = {
  research_question?: string;
  title?: string;
  domain?: string | null;
  objectives?: string[];
  desired_output?: string | null;
  scope?: string | null;
};

export async function updateResearch(id: string, payload: ResearchUpdate) {
  return apiFetch<Research>(`/research/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteResearch(id: string) {
  return apiFetch<void>(`/research/${id}`, { method: "DELETE" });
}

export async function generatePlan(id: string) {
  return apiFetch<ResearchDetail>(`/research/${id}/plan`, { method: "POST" });
}

export async function startResearch(id: string) {
  return apiFetch<Research>(`/research/${id}/start`, { method: "POST" });
}

export async function pauseResearch(id: string) {
  return apiFetch<Research>(`/research/${id}/pause`, { method: "POST" });
}

export async function listApprovals() {
  return apiFetch<Approval[]>("/approvals");
}

export async function decideApproval(
  approvalId: string,
  decision: "approve" | "reject" | "request_changes",
  reason?: string,
) {
  return apiFetch<Approval>(`/approvals/${approvalId}/decision`, {
    method: "POST",
    body: JSON.stringify({ decision, reason }),
  });
}

export async function systemStatus() {
  return apiFetch<SystemStatus>("/system/status", {}, false);
}

export async function listAgents() {
  return apiFetch<AgentInfo[]>("/agents");
}

async function downloadReportFile(researchId: string, ext: "pdf" | "pptx" | "xlsx") {
  let blob: Blob;
  if (DEMO_MODE) {
    blob = mockReportBlob(ext);
  } else {
    const token = getToken("access_token");
    const res = await fetch(`${API_BASE}/research/${researchId}/report/${ext}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw await parseError(res);
    blob = await res.blob();
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `nexus-report-${researchId}.${ext}`;
  a.click();
  URL.revokeObjectURL(url);
}

export function reportPdfUrl(researchId: string) {
  return `${API_BASE}/research/${researchId}/report/pdf`;
}

export async function downloadReportPdf(researchId: string) {
  return downloadReportFile(researchId, "pdf");
}

export async function downloadReportPptx(researchId: string) {
  return downloadReportFile(researchId, "pptx");
}

export async function downloadReportXlsx(researchId: string) {
  return downloadReportFile(researchId, "xlsx");
}

export { API_BASE, clearTokens, getToken };
