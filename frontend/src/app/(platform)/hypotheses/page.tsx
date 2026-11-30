"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Atom, FlaskConical, Radar, Search } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/i18n/provider";
import { ApiError, getResearch, listResearch, type Hypothesis, type Research } from "@/lib/api";

type HypothesisRow = Hypothesis & { project_id: string; project_title: string };

export default function HypothesesPage() {
  const { t, format } = useI18n();
  const [rows, setRows] = useState<HypothesisRow[]>([]);
  const [projects, setProjects] = useState<Research[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const list = await listResearch();
        if (cancelled) return;
        setProjects(list);
        const details = await Promise.all(
          list.slice(0, 20).map(async (r) => {
            try { return await getResearch(r.id); } catch { return null; }
          }),
        );
        if (cancelled) return;
        const aggregated: HypothesisRow[] = [];
        for (const detail of details) {
          if (!detail) continue;
          for (const h of detail.hypotheses ?? []) {
            aggregated.push({ ...h, project_id: detail.id, project_title: detail.title });
          }
        }
        setRows(aggregated);
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiError ? err.detail : t.hypotheses.loadError);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [t.hypotheses.loadError]);

  const statuses = useMemo(() => Array.from(new Set(rows.map((r) => r.status.toUpperCase()))).sort(), [rows]);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (statusFilter !== "ALL" && row.status.toUpperCase() !== statusFilter) return false;
      if (!needle) return true;
      return [row.description, row.rationale, row.project_title, row.validation_method]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(needle));
    });
  }, [rows, query, statusFilter]);

  const supported = rows.filter((r) => ["SUPPORTED", "VERIFIED"].includes(r.status.toUpperCase())).length;
  const open = rows.filter((r) => ["OPEN", "PROPOSED"].includes(r.status.toUpperCase())).length;

  return (
    <div className="mx-auto w-full max-w-[1800px] space-y-6">
      <section className="relative overflow-hidden rounded-[2rem] border border-cyan/20 bg-[linear-gradient(135deg,#020617_0%,#071426_45%,#0b2b4a_100%)] p-7 text-white sm:p-8">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(0,212,255,0.2),transparent_30%),radial-gradient(circle_at_80%_30%,rgba(124,58,237,0.18),transparent_30%),radial-gradient(circle_at_50%_100%,rgba(21,94,239,0.2),transparent_40%)]" />
        <div className="nexus-grid absolute inset-0 opacity-20" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan">
              <Atom className="h-3.5 w-3.5" />
              {t.sidebar.hypothesisLab}
            </p>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">{t.hypotheses.title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">{t.hypotheses.subtitle}</p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: t.hypotheses.title, value: rows.length },
              { label: t.status.OPEN ?? "Open", value: open },
              { label: t.status.SUPPORTED ?? "Supported", value: supported },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur">
                <p className="text-[10px] uppercase tracking-[0.18em] text-white/45">{s.label}</p>
                <p className="mt-1 text-2xl font-semibold">{s.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {error ? <p className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}

      {loading ? (
        <div className="rounded-2xl border border-[#d7e0ef] bg-white/80 p-8 text-sm text-[#667085]">{t.hypotheses.loading}</div>
      ) : projects.length === 0 ? (
        <EmptyState icon={Search} title={t.hypotheses.noProjectsTitle} description={t.hypotheses.noProjectsDescription} action={<Button asChild><Link href="/research/new">{t.hypotheses.newInvestigation}</Link></Button>} />
      ) : (
        <section className="rounded-[1.75rem] border border-[#d7e0ef] bg-[linear-gradient(180deg,#ffffff,#f8fbff)] p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.hypotheses.searchPlaceholder} className="h-11 border-[#d7e0ef] pl-9" aria-label={t.common.search} />
            </div>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label={t.hypotheses.statusFilter} className="h-11 rounded-md border border-[#d7e0ef] bg-white px-3 text-sm text-[#344054] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <option value="ALL">{t.hypotheses.allStatuses}</option>
              {statuses.map((s) => <option key={s} value={s}>{t.status[s] ?? s}</option>)}
            </select>
            <span className="text-xs text-[#667085]">{format(t.hypotheses.count, { count: filtered.length })}</span>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {rows.length === 0 ? (
              <div className="md:col-span-2 2xl:col-span-3">
                <EmptyState icon={FlaskConical} title={t.hypotheses.emptyTitle} description={t.hypotheses.emptyDescription} action={<Button asChild variant="outline"><Link href="/research">{t.hypotheses.browse}</Link></Button>} />
              </div>
            ) : filtered.length === 0 ? (
              <div className="md:col-span-2 2xl:col-span-3">
                <EmptyState icon={FlaskConical} title={t.common.noResults} description={t.hypotheses.noResults} action={<Button variant="outline" onClick={() => { setQuery(""); setStatusFilter("ALL"); }}>{t.common.removeFilters}</Button>} />
              </div>
            ) : (
              filtered.map((h, idx) => (
                <Card key={`${h.project_id}-${h.id}`} className="group relative overflow-hidden border-[#d7e0ef] bg-white/90 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                  <div className="absolute inset-x-0 top-0 h-1 bg-[linear-gradient(90deg,#00d4ff,#155eef,#7c3aed)] opacity-70" />
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-[#155eef]">
                        <Radar className="h-4 w-4" />
                        <span className="text-[11px] font-semibold uppercase tracking-[0.16em]">H-{String(idx + 1).padStart(2, "0")}</span>
                      </div>
                      <StatusBadge status={h.status} />
                    </div>
                    <CardTitle className="mt-3 text-base leading-snug text-[#101828]">{h.description}</CardTitle>
                    <CardDescription>
                      <Link href={`/research/${h.project_id}`} className="text-[#155eef] hover:underline">{h.project_title}</Link>
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {h.rationale ? <p className="text-sm leading-relaxed text-[#475467]">{h.rationale}</p> : null}
                    {h.validation_method ? (
                      <div className="rounded-xl border border-[#e4e7ec] bg-[#f8fafc] p-3 text-xs text-[#475467]">
                        <span className="font-medium text-[#344054]">{format(t.hypotheses.validation, { value: h.validation_method })}</span>
                      </div>
                    ) : null}
                    <div className="flex items-center gap-2 text-[11px] text-[#667085]">
                      <Radar className="h-3.5 w-3.5 text-cyan" />
                      {t.sidebar.hypothesisLab}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
}
