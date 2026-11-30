/* Client-side demo/mock backend for Vercel deployment without external API. */
import type {
  AgentInfo, Approval, Research, ResearchCreate, ResearchDetail, ResearchUpdate,
  SystemStatus, TokenResponse, User,
} from "./api";

type DB = {
  user: User | null;
  password: string;
  researches: ResearchDetail[];
};

const KEY = "nexus_demo_db_v1";
const now = () => new Date().toISOString();
const uid = () => (globalThis.crypto?.randomUUID?.() ?? `id_${Math.random().toString(16).slice(2)}${Date.now()}`);

function seed(): DB {
  return {
    user: { id: uid(), email: "demo@nexus-demo.org", full_name: "NEXUS Demo", created_at: now() },
    password: "NexusDemo2026!",
    researches: [],
  };
}

function load(): DB {
  if (typeof window === "undefined") return seed();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) { const d = seed(); save(d); return d; }
    return JSON.parse(raw) as DB;
  } catch { const d = seed(); save(d); return d; }
}
function save(db: DB) { if (typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify(db)); }

function tok(db: DB): TokenResponse {
  return { access_token: `demo-access-${db.user?.id}`, refresh_token: `demo-refresh-${db.user?.id}`, token_type: "bearer" };
}

function ensureAuth(db: DB) {
  const t = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  if (!t || !t.startsWith("demo-access-") || !db.user) throw new MockErr(401, "Not authenticated");
}

class MockErr extends Error { status: number; detail: string; constructor(s: number, d: string) { super(d); this.status = s; this.detail = d; } }

const agents: AgentInfo[] = [
  { agent_type: "research", name: "Research Agent", specialization: "Scientific literature discovery" },
  { agent_type: "evidence", name: "Evidence Agent", specialization: "Claim and evidence extraction" },
  { agent_type: "hypothesis", name: "Hypothesis Agent", specialization: "Investigable hypothesis generation" },
  { agent_type: "data_scientist", name: "Data Scientist Agent", specialization: "Quantitative analysis" },
  { agent_type: "critical_review", name: "Critical Review Agent", specialization: "Contradiction and limitation analysis" },
  { agent_type: "synthesis", name: "Synthesis Agent", specialization: "Traceable research report synthesis" },
];

const planSteps = [
  { name: "Discover scientific sources", description: "Search OpenAlex for peer-reviewed literature relevant to the research question.", agent_type: "research", depends_on: [], expected_output: "Curated list of sources with metadata and URLs" },
  { name: "Extract evidence", description: "Extract verifiable claims and excerpts linked to original sources.", agent_type: "evidence", depends_on: ["Discover scientific sources"], expected_output: "Evidence records with verification status" },
  { name: "Formulate hypotheses", description: "Identify gaps and propose testable hypotheses grounded in collected evidence.", agent_type: "hypothesis", depends_on: ["Extract evidence"], expected_output: "Structured hypotheses with supporting and contradicting evidence" },
  { name: "Critical review", description: "Identify contradictions, limitations, biases and unanswered questions.", agent_type: "critical_review", depends_on: ["Formulate hypotheses"], expected_output: "Critical review findings" },
  { name: "Synthesize report", description: "Produce a structured research report with traceable references.", agent_type: "synthesis", depends_on: ["Critical review"], expected_output: "Versioned research report" },
];

function makeSources(rid: string) {
  const base = [
    ["Urban greening for heat mitigation: A systematic review", ["Li, X.", "Zhou, Y."], 2023, "10.1016/j.ufug.2023.1279", "Urban Forestry & Urban Greening"],
    ["Cool pavements and urban heat island reduction", ["Santamouris, M."], 2022, "10.1016/j.enbuild.2022.112", "Energy and Buildings"],
    ["Cost-effectiveness of urban heat adaptation strategies", ["Johnson, K.", "Patel, R."], 2024, "10.1016/j.cities.2024.104", "Cities"],
    ["Tree canopy cover and surface temperature in cities", ["Wang, J.", "Chen, L."], 2021, "10.1016/j.scitotenv.2021.148", "Science of the Total Environment"],
  ];
  return base.map((b, i) => ({
    id: uid(), title: b[0] as string, authors: b[1] as string[], year: b[2] as number, doi: b[3] as string,
    url: `https://doi.org/${b[3]}`, venue: b[4] as string, abstract: `Study examining ${String(b[0]).toLowerCase()}.`,
    provider: "openalex", created_at: now(),
  }));
}

function buildCompleted(r: ResearchDetail) {
  const sources = makeSources(r.id);
  const evidence = sources.slice(0, 3).map((s, i) => ({
    id: uid(), claim_id: uid(), source_id: s.id,
    excerpt: `Evidence extracted from "${s.title}" indicating measurable urban heat reduction effects.`,
    location: "abstract", verification_status: i === 0 ? "PARTIALLY_VERIFIED" : "PENDING_VERIFICATION",
    notes: "Demo-mode evidence.", created_at: now(), source: s,
  }));
  const hypotheses = [
    { id: uid(), description: "Urban greening interventions reduce local surface temperatures in dense built environments.", rationale: "Supported by multiple observational studies; requires local cost-stratified validation.", supporting_evidence_ids: [evidence[0]?.id], contradicting_evidence_ids: [], variables: ["intervention_type","urban_density","temperature_delta","cost"], validation_method: "Compare reported effect sizes across climate zones and implementation scales.", status: "PROPOSED", created_at: now() },
    { id: uid(), description: "Reflective pavements are most cost-effective in dry, high-irradiance climates with limited vegetation cover.", rationale: "Conditional effectiveness; do not treat as established fact.", supporting_evidence_ids: [evidence[1]?.id], contradicting_evidence_ids: [], variables: ["albedo","climate_zone","vegetation_cover"], validation_method: "Stratified evidence synthesis by climate and surface type.", status: "PROPOSED", created_at: now() },
  ];
  const report = {
    id: uid(), project_id: r.id, version: 1, title: "Research Report", created_at: now(),
    content: {
      executive_summary: `This demo report synthesizes retrieved literature for: "${r.research_question}". Findings are provisional and should be validated with full-text review.`,
      research_question: r.research_question,
      methodology: "Demo mode: simulated multi-agent pipeline with representative literature-backed structure. In production, NEXUS retrieves real OpenAlex sources and runs configured agents.",
      research_findings: ["Urban greening shows consistent but context-dependent cooling effects.", "Reflective materials can reduce surface temperature, with comfort trade-offs.", "Cost-effectiveness varies by climate, scale, and maintenance."],
      evidence, hypotheses,
      critical_review: { contradictions: ["Cooling magnitude varies by climate zone and measurement method."], methodological_limitations: ["Demo data is illustrative; full-text verification needed."], possible_biases: ["Publication bias toward positive pilot studies."], open_questions: ["Which interventions are most affordable at city scale?"] },
      limitations: ["Demo mode does not query live external APIs or LLMs.", "Evidence is representative, not exhaustive."],
      conclusions: ["Combine greening and reflective strategies based on local context.", "Prioritize interventions with measurable cooling per dollar and maintenance feasibility."],
      references: sources.map(s => ({ title: s.title, authors: s.authors, year: s.year, doi: s.doi, url: s.url, venue: s.venue, provider: s.provider })),
      generated_at: now(),
    }
  };
  r.sources = sources;
  r.evidence = evidence as any;
  r.hypotheses = hypotheses as any;
  r.reports = [report as any];
  r.status = "COMPLETED"; r.current_stage = "report"; r.progress = 100; r.updated_at = now();
  r.executions = planSteps.map((s, i) => ({ id: uid(), project_id: r.id, task_id: r.tasks[i]?.id ?? null, agent_type: s.agent_type, status: "COMPLETED", progress: 100, message: `Completed ${s.name}`, output_payload: { summary: `Completed ${s.name}` }, error_message: null, started_at: now(), finished_at: now(), created_at: now() })) as any;
  r.tasks = r.tasks.map(t => ({ ...t, status: "COMPLETED", updated_at: now() }));
}

export async function mockApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const db = load();
  const method = (options.method || "GET").toUpperCase();
  const body = options.body ? JSON.parse(String(options.body)) : null;
  const m = (p: RegExp) => path.match(p);

  if (path === "/auth/register" && method === "POST") {
    if (db.user && db.user.email === body.email.toLowerCase()) throw new MockErr(400, "Email already registered");
    db.user = { id: uid(), email: body.email.toLowerCase(), full_name: body.full_name, created_at: now() };
    db.password = body.password; save(db); return tok(db) as T;
  }
  if (path === "/auth/login" && method === "POST") {
    if (!db.user || db.user.email !== body.email.toLowerCase() || db.password !== body.password) throw new MockErr(401, "Invalid email or password");
    save(db); return tok(db) as T;
  }
  if (path === "/auth/refresh" && method === "POST") { if (!db.user) throw new MockErr(401, "Invalid refresh token"); return tok(db) as T; }
  if (path === "/auth/logout" && method === "POST") return { message: "Signed out" } as T;
  if (path === "/auth/forgot-password") return { message: "If the account exists, a reset email will be sent.", detail: "Demo mode: email delivery not configured." } as T;
  if (path === "/auth/reset-password") return { message: "Password updated successfully (demo mode)." } as T;

  if (path === "/system/status") return { app: "NEXUS", environment: "demo", llm_configured: false, email_configured: false, database: "demo-localStorage" } as T;
  if (path === "/agents") { ensureAuth(db); return agents as T; }

  if (path === "/users/me" && method === "GET") { ensureAuth(db); return db.user as T; }
  if (path === "/users/me" && method === "PATCH") {
    ensureAuth(db);
    if (body.full_name) db.user!.full_name = body.full_name;
    if (body.new_password) {
      if (body.current_password !== db.password) throw new MockErr(400, "Current password is incorrect");
      db.password = body.new_password;
    }
    save(db); return db.user as T;
  }

  if (path === "/research" && method === "GET") { ensureAuth(db); return db.researches.map(({plans,tasks,executions,sources,evidence,hypotheses,approvals,reports,...r})=>r) as T; }
  if (path === "/research" && method === "POST") {
    ensureAuth(db);
    const p = body as ResearchCreate;
    const r: ResearchDetail = {
      id: uid(), title: p.title || p.research_question.slice(0,120), research_question: p.research_question,
      domain: p.domain ?? null, objectives: p.objectives ?? [], desired_output: p.desired_output ?? null, scope: p.scope ?? null,
      status: "DRAFT", current_stage: "question", progress: 5, error_message: null, created_at: now(), updated_at: now(),
      plans: [], tasks: [], executions: [], sources: [], evidence: [], hypotheses: [], approvals: [], reports: [],
    };
    db.researches.unshift(r); save(db);
    const {plans,tasks,executions,sources,evidence,hypotheses,approvals,reports,...rest} = r; return rest as T;
  }

  let rm = m(/^\/research\/([^/]+)$/);
  if (rm) {
    ensureAuth(db);
    const r = db.researches.find(x => x.id === rm![1]); if (!r) throw new MockErr(404, "Research not found");
    if (method === "GET") {
      if (r.status === "RUNNING") {
        const started = new Date(r.updated_at).getTime();
        if (Date.now() - started > 3000) { buildCompleted(r); save(db); }
      }
      return r as T;
    }
    if (method === "PATCH") { Object.assign(r, body); r.updated_at = now(); save(db); const {plans,tasks,executions,sources,evidence,hypotheses,approvals,reports,...rest}=r; return rest as T; }
    if (method === "DELETE") { db.researches = db.researches.filter(x => x.id !== r.id); save(db); return undefined as T; }
  }
  rm = m(/^\/research\/([^/]+)\/plan$/);
  if (rm && method === "POST") {
    ensureAuth(db); const r = db.researches.find(x => x.id === rm![1]); if (!r) throw new MockErr(404, "Research not found");
    const plan = { id: uid(), project_id: r.id, version: r.plans.length+1, summary: `Investigation plan for: ${r.research_question.slice(0,160)}`, steps: planSteps, status: "AWAITING_APPROVAL", created_at: now() };
    r.plans = [plan as any]; r.tasks = planSteps.map((s,i)=>({id:uid(),project_id:r.id,name:s.name,description:s.description,agent_type:s.agent_type,status:"PENDING",depends_on:s.depends_on,expected_output:s.expected_output,result:null,order_index:i,created_at:now(),updated_at:now()})) as any;
    const approval = { id: uid(), project_id: r.id, operation: "approve_research_plan", status: "PENDING", requested_payload: { plan_summary: plan.summary, steps: planSteps }, decision_reason: null, decided_at: null, created_at: now() };
    r.approvals = [approval as any, ...r.approvals.filter(a=>a.status!=="PENDING")];
    r.status = "AWAITING_APPROVAL"; r.current_stage = "approval"; r.progress = 20; r.updated_at = now(); save(db); return r as T;
  }
  rm = m(/^\/research\/([^/]+)\/start$/);
  if (rm && method === "POST") {
    ensureAuth(db); const r = db.researches.find(x => x.id === rm![1]); if (!r) throw new MockErr(404, "Research not found");
    r.status = "RUNNING"; r.current_stage = "discovery"; r.progress = 30; r.updated_at = now(); save(db);
    setTimeout(() => { const db2 = load(); const rr = db2.researches.find(x=>x.id===r.id); if (rr && rr.status==="RUNNING") { buildCompleted(rr); save(db2); } }, 2500);
    const {plans,tasks,executions,sources,evidence,hypotheses,approvals,reports,...rest}=r; return rest as T;
  }
  rm = m(/^\/research\/([^/]+)\/pause$/);
  if (rm && method === "POST") { ensureAuth(db); const r = db.researches.find(x=>x.id===rm![1]); if(!r) throw new MockErr(404,"Research not found"); r.status="PAUSED"; r.updated_at=now(); save(db); const {plans,tasks,executions,sources,evidence,hypotheses,approvals,reports,...rest}=r; return rest as T; }

  if (path === "/approvals" && method === "GET") { ensureAuth(db); return db.researches.flatMap(r=>r.approvals).filter(a=>a.status==="PENDING") as T; }
  rm = m(/^\/approvals\/([^/]+)\/decision$/);
  if (rm && method === "POST") {
    ensureAuth(db);
    for (const r of db.researches) {
      const a = r.approvals.find(x=>x.id===rm![1]);
      if (a) { a.status = body.decision === "approve" ? "APPROVED" : body.decision === "reject" ? "REJECTED" : "CHANGES_REQUESTED"; a.decision_reason = body.reason; a.decided_at = now();
        if (body.decision === "approve") { r.status="READY"; r.current_stage="approved"; r.progress=25; r.plans=r.plans.map(p=>({...p,status:"APPROVED"})) as any; }
        r.updated_at=now(); save(db); return a as T; }
    }
    throw new MockErr(404, "Approval not found");
  }

  throw new MockErr(404, `Demo mode: no mock for ${method} ${path}`);
}

export function mockReportBlob(ext: "pdf"|"pptx"|"xlsx") {
  const text = "NEXUS demo report export. In production, a full formatted report is generated.";
  if (ext === "pdf") return new Blob([`%PDF-1.4\n% NEXUS Demo\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n${text}`], {type:"application/pdf"});
  if (ext === "xlsx") return new Blob([text], {type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
  return new Blob([text], {type:"application/vnd.openxmlformats-officedocument.presentationml.presentation"});
}
