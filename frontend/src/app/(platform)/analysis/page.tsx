"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  BookOpen,
  CheckCircle2,
  FileText,
  FlaskConical,
  Gauge,
  Layers3,
  TrendingUp,
} from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useI18n } from "@/i18n/provider";
import { ApiError, getResearch, listResearch, type Research } from "@/lib/api";

type Totals = { evidence: number; hypotheses: number; reports: number; sources: number };

export default function AnalysisPage() {
  const { t, format } = useI18n();
  const [items, setItems] = useState<Research[]>([]);
  const [totals, setTotals] = useState<Totals>({ evidence: 0, hypotheses: 0, reports: 0, sources: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await listResearch();
        if (cancelled) return;
        setItems(data);
        const details = await Promise.all(
          data.slice(0, 20).map(async (r) => {
            try { return await getResearch(r.id); } catch { return null; }
          }),
        );
        if (cancelled) return;
        const next = { evidence: 0, hypotheses: 0, reports: 0, sources: 0 };
        for (const d of details) {
          if (!d) continue;
          next.evidence += d.evidence?.length ?? 0;
          next.hypotheses += d.hypotheses?.length ?? 0;
          next.reports += d.reports?.length ?? 0;
          next.sources += d.sources?.length ?? 0;
        }
        setTotals(next);
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiError ? err.detail : t.analysis.loadError);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [t.analysis.loadError]);

  const metrics = useMemo(() => {
    const total = items.length;
    const completed = items.filter((i) => i.status.toUpperCase() === "COMPLETED").length;
    const active = items.filter((i) => ["RUNNING", "PLANNING", "AWAITING_APPROVAL", "READY"].includes(i.status.toUpperCase())).length;
    const avgProgress = total ? Math.round(items.reduce((sum, i) => sum + (i.progress || 0), 0) / total) : 0;
    const completionRate = total ? Math.round((completed / total) * 100) : 0;
    return { total, completed, active, avgProgress, completionRate };
  }, [items]);

  const statusBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      const key = item.status.toUpperCase();
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [items]);

  const kpis = [
    { label: t.overview.statsTotal, value: String(metrics.total), icon: Layers3, tone: "bg-[#eff6ff] text-[#155eef]" },
    { label: t.overview.statsActive, value: String(metrics.active), icon: Activity, tone: "bg-[#ecfeff] text-[#0891b2]" },
    { label: t.overview.statsCompleted, value: String(metrics.completed), icon: CheckCircle2, tone: "bg-[#ecfdf3] text-[#039855]" },
    { label: t.analysis.avgProgress, value: `${metrics.avgProgress}%`, icon: Gauge, tone: "bg-[#fff7ed] text-[#ea580c]" },
  ];

  const entityKpis = [
    { label: t.workspace.stats.sources, value: totals.sources, icon: BookOpen, tone: "bg-[#eff6ff] text-[#155eef]" },
    { label: t.workspace.stats.evidence, value: totals.evidence, icon: BarChart3, tone: "bg-[#ecfeff] text-[#0891b2]" },
    { label: t.workspace.stats.hypotheses, value: totals.hypotheses, icon: FlaskConical, tone: "bg-[#f5f3ff] text-[#7c3aed]" },
    { label: t.sidebar.researchReports, value: totals.reports, icon: FileText, tone: "bg-[#ecfdf3] text-[#039855]" },
  ];

  return (
    <div className="mx-auto w-full max-w-[1800px] space-y-6">
      <section className="relative overflow-hidden rounded-[2rem] border border-[#d7e0ef] bg-[linear-gradient(135deg,#071426_0%,#0b1f3f_55%,#155eef_140%)] p-7 text-white sm:p-8">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(0,212,255,0.2),transparent_35%)]" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan">
              <BarChart3 className="h-3.5 w-3.5" />
              {t.sidebar.dataAnalysis}
            </p>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">{t.analysis.title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">{t.analysis.subtitle}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 backdrop-blur">
            <p className="text-[11px] uppercase tracking-[0.2em] text-white/50">{t.analysis.completionRate}</p>
            <p className="mt-1 text-3xl font-semibold">{metrics.completionRate}%</p>
            <p className="text-xs text-white/60">{metrics.completed}/{metrics.total || 0}</p>
          </div>
        </div>
      </section>

      {error ? <p className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}

      {loading ? (
        <div className="rounded-2xl border border-[#d7e0ef] bg-white/80 p-8 text-sm text-[#667085]">{t.analysis.loading}</div>
      ) : items.length === 0 ? (
        <EmptyState icon={BarChart3} title={t.analysis.emptyTitle} description={t.analysis.emptyDescription} action={<div className="flex flex-wrap justify-center gap-2"><Button asChild><Link href="/research/new">{t.analysis.start}</Link></Button><Button asChild variant="outline"><Link href="/research">{t.analysis.browse}</Link></Button></div>} />
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {kpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div key={kpi.label} className="rounded-2xl border border-[#d7e0ef] bg-white/85 p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm text-[#667085]">{kpi.label}</p>
                      <p className="mt-2 text-3xl font-semibold tracking-tight text-[#101828]">{kpi.value}</p>
                    </div>
                    <div className={`rounded-xl p-2.5 ${kpi.tone}`}><Icon className="h-5 w-5" /></div>
                  </div>
                </div>
              );
            })}
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {entityKpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div key={kpi.label} className="rounded-2xl border border-[#d7e0ef] bg-white/85 p-5 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className={`rounded-xl p-2.5 ${kpi.tone}`}><Icon className="h-5 w-5" /></div>
                    <div>
                      <p className="text-2xl font-semibold tracking-tight text-[#101828]">{kpi.value}</p>
                      <p className="text-sm text-[#667085]">{kpi.label}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>

          <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
            <Card className="border-[#d7e0ef] bg-white/85 shadow-sm">
              <CardHeader>
                <CardTitle className="text-base text-[#101828]">{t.analysis.statusDistribution}</CardTitle>
                <CardDescription>{t.analysis.noteBody}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {statusBreakdown.map(([status, count]) => {
                  const pct = metrics.total ? Math.round((count / metrics.total) * 100) : 0;
                  return (
                    <div key={status} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <div className="flex items-center gap-2"><StatusBadge status={status} /></div>
                        <span className="text-[#667085]">{count} · {pct}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[#e4e7ec]">
                        <div className="h-full rounded-full bg-[linear-gradient(90deg,#155eef,#00d4ff)]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card className="border-[#d7e0ef] bg-white/85 shadow-sm">
              <CardHeader>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-base text-[#101828]">{t.analysis.projects}</CardTitle>
                    <CardDescription>{format(t.analysis.count, { count: items.length })}</CardDescription>
                  </div>
                  <TrendingUp className="h-5 w-5 text-[#155eef]" />
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {items.map((item) => (
                  <Link key={item.id} href={`/research/${item.id}`} className="block rounded-2xl border border-[#e4e7ec] p-4 transition hover:border-[#155eef]/30 hover:bg-[#f8fbff]">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium text-[#101828]">{item.title}</p>
                          <StatusBadge status={item.status} />
                        </div>
                        <p className="mt-1 text-xs text-[#667085]">{t.analysis.stage}: {item.current_stage ? (t.workspace.stages[item.current_stage] ?? item.current_stage) : "—"}</p>
                      </div>
                      <div className="w-full sm:w-48">
                        <div className="mb-1 flex justify-between text-xs text-[#667085]"><span>{t.analysis.progress}</span><span>{item.progress}%</span></div>
                        <Progress value={item.progress} />
                      </div>
                    </div>
                  </Link>
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
