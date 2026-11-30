"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Download,
  Pause,
  Pencil,
  Play,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/i18n/provider";
import {
  ApiError,
  decideApproval,
  deleteResearch,
  downloadReportPdf,
  downloadReportPptx,
  downloadReportXlsx,
  generatePlan,
  getResearch,
  pauseResearch,
  startResearch,
  updateResearch,
  type ResearchDetail,
} from "@/lib/api";
import { formatDate, statusLabel } from "@/lib/utils";

type EditForm = {
  question: string;
  title: string;
  domain: string;
  objectives: string;
  desiredOutput: string;
  scope: string;
};

export default function ResearchWorkspacePage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const { t, format, locale } = useI18n();

  const [data, setData] = useState<ResearchDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editForm, setEditForm] = useState<EditForm>({
    question: "",
    title: "",
    domain: "",
    objectives: "",
    desiredOutput: "",
    scope: "",
  });

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const detail = await getResearch(id);
        setData(detail);
        setError(null);
      } catch (err) {
        setError(err instanceof ApiError ? err.detail : t.workspace.loadError);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [id, t.workspace.loadError],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const status = data?.status?.toUpperCase() ?? "";
  const shouldPoll = status === "RUNNING" || status === "PLANNING";

  useEffect(() => {
    if (!shouldPoll) return;
    const timer = setInterval(() => {
      void load(true);
    }, 3000);
    return () => clearInterval(timer);
  }, [shouldPoll, load]);

  const latestPlan = useMemo(() => {
    if (!data?.plans?.length) return null;
    return [...data.plans].sort((a, b) => b.version - a.version)[0];
  }, [data]);

  const pendingApprovals = useMemo(
    () => data?.approvals?.filter((a) => a.status.toUpperCase() === "PENDING") ?? [],
    [data],
  );

  const criticalReviews = useMemo(
    () => data?.executions?.filter((e) => e.agent_type === "critical_review") ?? [],
    [data],
  );

  const analysisRuns = useMemo(
    () =>
      data?.executions?.filter((e) => e.agent_type === "data_scientist" && e.output_payload) ?? [],
    [data],
  );

  const nodeLabel = useCallback(
    (value: string) => (t.nodes as Record<string, string>)[value] ?? statusLabel(value),
    [t.nodes],
  );

  const stageLabel = useCallback(
    (value: string) => t.workspace.stages[value] ?? nodeLabel(value),
    [t.workspace.stages, nodeLabel],
  );

  const operationLabel = useCallback(
    (value: string) =>
      value === "approve_research_plan"
        ? t.workspace.approveResearchPlan
        : statusLabel(value),
    [t.workspace.approveResearchPlan],
  );

  function beginEdit() {
    if (!data) return;
    setEditForm({
      question: data.research_question,
      title: data.title,
      domain: data.domain ?? "",
      objectives: (data.objectives ?? []).join("\n"),
      desiredOutput: data.desired_output ?? "",
      scope: data.scope ?? "",
    });
    setEditing(true);
  }

  async function onSaveEdit(event: FormEvent) {
    event.preventDefault();
    setSavingEdit(true);
    try {
      await updateResearch(id, {
        research_question: editForm.question.trim(),
        title: editForm.title.trim() || undefined,
        domain: editForm.domain.trim() || null,
        objectives: editForm.objectives
          .split("\n")
          .map((entry) => entry.trim())
          .filter(Boolean),
        desired_output: editForm.desiredOutput.trim() || null,
        scope: editForm.scope.trim() || null,
      });
      await load(true);
      setEditing(false);
      toast.success(t.workspace.updatedOk);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.detail : t.workspace.updateError);
    } finally {
      setSavingEdit(false);
    }
  }

  async function onStart() {
    setActionLoading("start");
    try {
      await startResearch(id);
      await load(true);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.detail : t.workspace.startError);
    } finally {
      setActionLoading(null);
    }
  }

  async function onPause() {
    setActionLoading("pause");
    try {
      await pauseResearch(id);
      await load(true);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.detail : t.workspace.pauseError);
    } finally {
      setActionLoading(null);
    }
  }

  async function onRegenerate() {
    setActionLoading("plan");
    try {
      await generatePlan(id);
      await load(true);
      toast.success(t.workspace.regenerateOk);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.detail : t.workspace.regenerateError);
    } finally {
      setActionLoading(null);
    }
  }

  async function onDelete() {
    const confirmed = window.confirm(
      `${t.workspace.deleteConfirm}\n\n${t.workspace.deleteWarning}`,
    );
    if (!confirmed) return;
    setActionLoading("delete");
    try {
      await deleteResearch(id);
      toast.success(t.workspace.deleted);
      router.push("/research");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.detail : t.workspace.deleteError);
      setActionLoading(null);
    }
  }

  async function onDecide(approvalId: string, decision: "approve" | "reject") {
    let reason: string | undefined;
    if (decision === "reject") {
      const input = window.prompt(t.workspace.rejectReason, "");
      if (input === null) return;
      reason = input.trim() || undefined;
    }
    setActionLoading(approvalId);
    try {
      await decideApproval(approvalId, decision, reason);
      await load(true);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.detail : t.workspace.decisionError);
    } finally {
      setActionLoading(null);
    }
  }

  async function onDownloadReport(kind: "pdf" | "pptx" | "xlsx") {
    setActionLoading(kind);
    try {
      if (kind === "pdf") await downloadReportPdf(id);
      if (kind === "pptx") await downloadReportPptx(id);
      if (kind === "xlsx") await downloadReportXlsx(id);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.detail : t.workspace.pdfError);
    } finally {
      setActionLoading(null);
    }
  }

  if (loading && !data) {
    return <p className="text-sm text-muted">{t.common.loading}</p>;
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <p className="rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error || t.workspace.notFound}
        </p>
        <Button asChild variant="outline">
          <Link href="/research">
            <ArrowLeft className="h-4 w-4" />
            {t.workspace.back}
          </Link>
        </Button>
      </div>
    );
  }

  const canPause = status === "RUNNING";
  const canStart = ["PAUSED", "READY", "DRAFT"].includes(status);
  const canRegenerate = !["RUNNING", "PLANNING"].includes(status);

  return (
    <div className="mx-auto w-full max-w-[1800px] space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0 space-y-2">
          <Link
            href="/research"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.workspace.back}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-navy">{data.title}</h1>
            <StatusBadge status={data.status} />
          </div>
          <p className="max-w-4xl text-sm text-muted">{data.research_question}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            <span>
              {t.workspace.stage}: {data.current_stage ? stageLabel(data.current_stage) : "—"}
            </span>
            <span>{format(t.workspace.updated, { date: formatDate(data.updated_at, locale) })}</span>
            {data.domain ? <span>{data.domain}</span> : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={beginEdit} disabled={editing}>
            <Pencil className="h-4 w-4" />
            {t.workspace.edit}
          </Button>
          {canRegenerate ? (
            <Button
              variant="outline"
              onClick={() => void onRegenerate()}
              disabled={actionLoading === "plan"}
            >
              <RefreshCw className="h-4 w-4" />
              {actionLoading === "plan" ? t.workspace.regenerating : t.workspace.regeneratePlan}
            </Button>
          ) : null}
          {canPause ? (
            <Button
              variant="outline"
              onClick={() => void onPause()}
              disabled={actionLoading === "pause"}
            >
              <Pause className="h-4 w-4" />
              {actionLoading === "pause" ? t.workspace.pausing : t.workspace.pause}
            </Button>
          ) : null}
          {canStart ? (
            <Button onClick={() => void onStart()} disabled={actionLoading === "start"}>
              <Play className="h-4 w-4" />
              {actionLoading === "start" ? t.workspace.starting : t.workspace.start}
            </Button>
          ) : null}
          <Button
            variant="destructive"
            onClick={() => void onDelete()}
            disabled={actionLoading === "delete"}
          >
            <Trash2 className="h-4 w-4" />
            {actionLoading === "delete" ? t.common.deleting : t.workspace.delete}
          </Button>
        </div>
      </div>

      {editing ? (
        <Card>
          <CardHeader>
            <CardTitle>{t.workspace.editTitle}</CardTitle>
            <CardDescription>{t.workspace.editBody}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSaveEdit} className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-2 lg:col-span-2">
                <Label htmlFor="edit-question">{t.workspace.question}</Label>
                <Textarea
                  id="edit-question"
                  value={editForm.question}
                  onChange={(e) => setEditForm((f) => ({ ...f, question: e.target.value }))}
                  minLength={10}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-title">{t.workspace.titleField}</Label>
                <Input
                  id="edit-title"
                  value={editForm.title}
                  onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-domain">{t.workspace.domain}</Label>
                <Input
                  id="edit-domain"
                  value={editForm.domain}
                  onChange={(e) => setEditForm((f) => ({ ...f, domain: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-desired">{t.workspace.desiredOutput}</Label>
                <Input
                  id="edit-desired"
                  value={editForm.desiredOutput}
                  onChange={(e) => setEditForm((f) => ({ ...f, desiredOutput: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-scope">{t.workspace.scope}</Label>
                <Textarea
                  id="edit-scope"
                  value={editForm.scope}
                  onChange={(e) => setEditForm((f) => ({ ...f, scope: e.target.value }))}
                />
              </div>
              <div className="space-y-2 lg:col-span-2">
                <Label htmlFor="edit-objectives">{t.workspace.objectivesField}</Label>
                <Textarea
                  id="edit-objectives"
                  value={editForm.objectives}
                  onChange={(e) => setEditForm((f) => ({ ...f, objectives: e.target.value }))}
                />
              </div>
              <div className="flex flex-wrap gap-2 lg:col-span-2">
                <Button type="submit" disabled={savingEdit}>
                  {savingEdit ? t.workspace.savingChanges : t.workspace.saveChanges}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditing(false)}
                  disabled={savingEdit}
                >
                  {t.common.cancel}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <div className="space-y-2 rounded-lg border border-border bg-surface p-4">
        <div className="flex justify-between text-xs text-muted">
          <span>{t.workspace.progress}</span>
          <span>{data.progress}%</span>
        </div>
        <Progress value={data.progress} />
        {data.error_message ? (
          <p className="text-sm text-destructive">{data.error_message}</p>
        ) : null}
      </div>

      {error ? (
        <p className="rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <Tabs defaultValue="overview">
        <TabsList className="h-auto w-full flex-wrap justify-start">
          <TabsTrigger value="overview">{t.workspace.tabs.overview}</TabsTrigger>
          <TabsTrigger value="plan">{t.workspace.tabs.plan}</TabsTrigger>
          <TabsTrigger value="agents">{t.workspace.tabs.agents}</TabsTrigger>
          <TabsTrigger value="evidence">{t.workspace.tabs.evidence}</TabsTrigger>
          <TabsTrigger value="hypotheses">{t.workspace.tabs.hypotheses}</TabsTrigger>
          <TabsTrigger value="critical">{t.workspace.tabs.critical}</TabsTrigger>
          <TabsTrigger value="report">{t.workspace.tabs.report}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: t.workspace.stats.sources, value: data.sources?.length ?? 0 },
              { label: t.workspace.stats.evidence, value: data.evidence?.length ?? 0 },
              { label: t.workspace.stats.hypotheses, value: data.hypotheses?.length ?? 0 },
              { label: t.workspace.stats.tasks, value: data.tasks?.length ?? 0 },
            ].map((stat) => (
              <Card key={stat.label}>
                <CardHeader className="pb-2">
                  <CardDescription>{stat.label}</CardDescription>
                  <CardTitle className="text-2xl">{stat.value}</CardTitle>
                </CardHeader>
              </Card>
            ))}
          </div>

          {data.objectives && data.objectives.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>{t.workspace.objectives}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
                  {data.objectives.map((o) => (
                    <li key={o}>{o}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}

          {pendingApprovals.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>{t.workspace.pendingApprovals}</CardTitle>
                <CardDescription>{t.workspace.pendingApprovalsBody}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {pendingApprovals.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-col gap-3 rounded-md border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-sm font-medium">{operationLabel(a.operation)}</p>
                      <p className="mt-1 text-xs text-muted">
                        {format(t.workspace.requested, {
                          date: formatDate(a.created_at, locale),
                        })}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => void onDecide(a.id, "approve")}
                        disabled={actionLoading === a.id}
                      >
                        {t.workspace.approve}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void onDecide(a.id, "reject")}
                        disabled={actionLoading === a.id}
                      >
                        {t.workspace.reject}
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>

        <TabsContent value="plan" className="space-y-4">
          {!latestPlan ? (
            <Card>
              <CardContent className="p-6 text-sm text-muted">{t.workspace.noPlan}</CardContent>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle>
                      {format(t.workspace.planVersion, { version: latestPlan.version })}
                    </CardTitle>
                    <StatusBadge status={latestPlan.status} />
                  </div>
                  <CardDescription>{latestPlan.summary}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {latestPlan.steps.map((step, idx) => (
                    <div key={idx} className="rounded-md border border-border p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium text-foreground">
                          {String(
                            step.name ??
                              format(t.workspace.stepFallback, { number: idx + 1 }),
                          )}
                        </p>
                        {step.agent_type ? (
                          <span className="text-xs text-muted">
                            {nodeLabel(String(step.agent_type))}
                          </span>
                        ) : null}
                      </div>
                      {step.description ? (
                        <p className="mt-1 text-sm text-muted">{String(step.description)}</p>
                      ) : null}
                      {step.expected_output ? (
                        <p className="mt-2 text-xs text-muted">
                          {format(t.workspace.expected, { value: String(step.expected_output) })}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </CardContent>
              </Card>

              {pendingApprovals.length > 0 ? (
                <Card>
                  <CardHeader>
                    <CardTitle>{t.workspace.decidePlan}</CardTitle>
                    <CardDescription>{t.workspace.decidePlanBody}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {pendingApprovals.map((a) => (
                      <div
                        key={a.id}
                        className="flex flex-col gap-3 rounded-md border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <p className="text-sm font-medium">{operationLabel(a.operation)}</p>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => void onDecide(a.id, "approve")}
                            disabled={actionLoading === a.id}
                          >
                            {t.workspace.approve}
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => void onDecide(a.id, "reject")}
                            disabled={actionLoading === a.id}
                          >
                            {t.workspace.reject}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ) : null}
            </>
          )}
        </TabsContent>

        <TabsContent value="agents" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{t.workspace.tasks}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {!data.tasks?.length ? (
                <p className="text-sm text-muted">{t.workspace.noTasks}</p>
              ) : (
                data.tasks
                  .slice()
                  .sort((a, b) => a.order_index - b.order_index)
                  .map((task) => (
                    <div
                      key={task.id}
                      className="flex flex-col gap-2 rounded-md border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="text-sm font-medium">{task.name}</p>
                        <p className="text-xs text-muted">
                          {nodeLabel(task.agent_type)} · {task.description}
                        </p>
                      </div>
                      <StatusBadge status={task.status} />
                    </div>
                  ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.workspace.executions}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {!data.executions?.length ? (
                <p className="text-sm text-muted">{t.workspace.noExecutions}</p>
              ) : (
                data.executions.map((ex) => (
                  <div key={ex.id} className="rounded-md border border-border p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium">{nodeLabel(ex.agent_type)}</p>
                      <StatusBadge status={ex.status} />
                    </div>
                    {ex.message ? (
                      <p className="mt-1 text-sm text-muted">{ex.message}</p>
                    ) : null}
                    <div className="mt-2 space-y-1">
                      <div className="flex justify-between text-xs text-muted">
                        <span>{formatDate(ex.started_at || ex.created_at, locale)}</span>
                        <span>{ex.progress}%</span>
                      </div>
                      <Progress value={ex.progress} />
                    </div>
                    {ex.error_message ? (
                      <p className="mt-2 text-xs text-destructive">{ex.error_message}</p>
                    ) : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.workspace.dataAnalysis}</CardTitle>
              <CardDescription>{t.workspace.dataAnalysisBody}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {analysisRuns.length === 0 ? (
                <p className="text-sm text-muted">{t.workspace.noAnalysis}</p>
              ) : (
                analysisRuns.map((ex) => (
                  <div key={ex.id} className="rounded-md border border-border p-3">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium">{nodeLabel(ex.agent_type)}</p>
                      <StatusBadge status={ex.status} />
                    </div>
                    <pre className="max-h-80 overflow-auto rounded-md bg-background p-3 text-xs text-foreground">
                      {JSON.stringify(ex.output_payload, null, 2)}
                    </pre>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="evidence" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{t.workspace.sources}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {!data.sources?.length ? (
                <p className="text-sm text-muted">{t.workspace.noSources}</p>
              ) : (
                data.sources.map((s) => (
                  <div key={s.id} className="rounded-md border border-border p-3">
                    <p className="text-sm font-medium">{s.title}</p>
                    <p className="mt-1 text-xs text-muted">
                      {[s.year, s.venue, s.provider].filter(Boolean).join(" · ")}
                    </p>
                    {s.url ? (
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-block text-xs text-institutional hover:underline"
                      >
                        {t.workspace.openSource}
                      </a>
                    ) : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.workspace.evidenceExcerpts}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {!data.evidence?.length ? (
                <p className="text-sm text-muted">{t.workspace.noEvidence}</p>
              ) : (
                data.evidence.map((ev) => (
                  <div key={ev.id} className="rounded-md border border-border p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={ev.verification_status} />
                      {ev.location ? (
                        <span className="text-xs text-muted">{ev.location}</span>
                      ) : null}
                    </div>
                    <p className="mt-2 text-sm text-foreground">{ev.excerpt}</p>
                    {ev.notes ? (
                      <p className="mt-1 text-xs text-muted">{ev.notes}</p>
                    ) : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="hypotheses" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{t.workspace.hypothesesTitle}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {!data.hypotheses?.length ? (
                <p className="text-sm text-muted">{t.workspace.noHypotheses}</p>
              ) : (
                data.hypotheses.map((h) => (
                  <div key={h.id} className="rounded-md border border-border p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={h.status} />
                    </div>
                    <p className="mt-2 text-sm font-medium text-foreground">{h.description}</p>
                    {h.rationale ? (
                      <p className="mt-1 text-sm text-muted">{h.rationale}</p>
                    ) : null}
                    {h.validation_method ? (
                      <p className="mt-2 text-xs text-muted">
                        {format(t.workspace.validation, { value: h.validation_method })}
                      </p>
                    ) : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="critical" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{t.workspace.criticalReview}</CardTitle>
              <CardDescription>{t.workspace.criticalReviewBody}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {criticalReviews.length === 0 ? (
                <p className="text-sm text-muted">{t.workspace.noCritical}</p>
              ) : (
                criticalReviews.map((ex) => (
                  <div key={ex.id} className="rounded-md border border-border p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge status={ex.status} />
                      <span className="text-xs text-muted">
                        {formatDate(ex.finished_at || ex.created_at, locale)}
                      </span>
                    </div>
                    {ex.message ? (
                      <p className="mt-2 text-sm text-muted">{ex.message}</p>
                    ) : null}
                    {ex.output_payload ? (
                      <pre className="mt-3 overflow-x-auto rounded-md bg-background p-3 text-xs text-foreground">
                        {JSON.stringify(ex.output_payload, null, 2)}
                      </pre>
                    ) : (
                      <p className="mt-2 text-sm text-muted">{t.workspace.noStructuredOutput}</p>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="report" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div>
                <CardTitle>{t.workspace.researchReports}</CardTitle>
                <CardDescription>{t.workspace.researchReportsBody}</CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => void onDownloadReport("pdf")} disabled={actionLoading === "pdf" || !data.reports?.length}>
                  <Download className="h-4 w-4" />
                  {actionLoading === "pdf" ? t.workspace.downloading : "PDF"}
                </Button>
                <Button variant="outline" size="sm" onClick={() => void onDownloadReport("pptx")} disabled={actionLoading === "pptx" || !data.reports?.length}>
                  <Download className="h-4 w-4" />
                  {actionLoading === "pptx" ? t.workspace.downloading : "PPTX"}
                </Button>
                <Button variant="outline" size="sm" onClick={() => void onDownloadReport("xlsx")} disabled={actionLoading === "xlsx" || !data.reports?.length}>
                  <Download className="h-4 w-4" />
                  {actionLoading === "xlsx" ? t.workspace.downloading : "XLSX"}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {!data.reports?.length ? (
                <p className="text-sm text-muted">{t.workspace.noReports}</p>
              ) : (
                data.reports.map((r) => (
                  <div key={r.id} className="rounded-md border border-border p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium">
                        {format(t.workspace.reportVersion, {
                          title: r.title,
                          version: r.version,
                        })}
                      </p>
                      <span className="text-xs text-muted">
                        {formatDate(r.created_at, locale)}
                      </span>
                    </div>
                    <pre className="mt-3 max-h-80 overflow-auto rounded-md bg-background p-3 text-xs text-foreground">
                      {JSON.stringify(r.content, null, 2)}
                    </pre>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
