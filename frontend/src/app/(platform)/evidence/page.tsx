"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BookOpen, Filter, Library, Search, ShieldCheck, ShieldQuestion } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/i18n/provider";
import { ApiError, getResearch, listResearch, type Evidence, type Research } from "@/lib/api";

type EvidenceRow = Evidence & { project_id: string; project_title: string };

export default function EvidencePage() {
  const { t, format } = useI18n();
  const [rows, setRows] = useState<EvidenceRow[]>([]);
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
            try {
              return await getResearch(r.id);
            } catch {
              return null;
            }
          }),
        );
        if (cancelled) return;
        const aggregated: EvidenceRow[] = [];
        for (const detail of details) {
          if (!detail) continue;
          for (const ev of detail.evidence ?? []) {
            aggregated.push({ ...ev, project_id: detail.id, project_title: detail.title });
          }
        }
        setRows(aggregated);
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiError ? err.detail : t.evidence.loadError);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [t.evidence.loadError]);

  const statuses = useMemo(
    () => Array.from(new Set(rows.map((r) => r.verification_status.toUpperCase()))).sort(),
    [rows],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (statusFilter !== "ALL" && row.verification_status.toUpperCase() !== statusFilter) return false;
      if (!needle) return true;
      return [row.excerpt, row.notes, row.project_title, row.location]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(needle));
    });
  }, [rows, query, statusFilter]);

  const verified = rows.filter((r) => r.verification_status.toUpperCase() === "VERIFIED").length;
  const pending = rows.filter((r) => r.verification_status.toUpperCase() !== "VERIFIED").length;

  const stats = [
    { label: t.evidence.title, value: rows.length, icon: Library, tone: "bg-[#eff6ff] text-[#155eef]" },
    { label: t.status.VERIFIED ?? "Verified", value: verified, icon: ShieldCheck, tone: "bg-[#ecfdf3] text-[#039855]" },
    { label: t.status.PENDING_VERIFICATION ?? "Pending", value: pending, icon: ShieldQuestion, tone: "bg-[#fff7ed] text-[#ea580c]" },
    { label: t.sidebar.myResearch, value: projects.length, icon: BookOpen, tone: "bg-[#f5f3ff] text-[#7c3aed]" },
  ];

  return (
    <div className="mx-auto w-full max-w-[1800px] space-y-6">
      <section className="relative overflow-hidden rounded-[2rem] border border-[#d7e0ef] bg-[linear-gradient(135deg,#071426_0%,#0b1f3f_55%,#155eef_140%)] p-7 text-white sm:p-8">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(0,212,255,0.2),transparent_35%)]" />
        <div className="relative max-w-3xl">
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan">
            <Library className="h-3.5 w-3.5" />
            {t.sidebar.evidenceExplorer}
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">{t.evidence.title}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">{t.evidence.subtitle}</p>
        </div>
      </section>

      {error ? <p className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}

      {loading ? (
        <div className="rounded-2xl border border-[#d7e0ef] bg-white/80 p-8 text-sm text-[#667085]">{t.evidence.loading}</div>
      ) : projects.length === 0 ? (
        <EmptyState icon={Search} title={t.evidence.noProjectsTitle} description={t.evidence.noProjectsDescription} action={<Button asChild><Link href="/research/new">{t.evidence.newInvestigation}</Link></Button>} />
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="rounded-2xl border border-[#d7e0ef] bg-white/85 p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm text-[#667085]">{stat.label}</p>
                      <p className="mt-2 text-3xl font-semibold tracking-tight text-[#101828]">{stat.value}</p>
                    </div>
                    <div className={`rounded-xl p-2.5 ${stat.tone}`}><Icon className="h-5 w-5" /></div>
                  </div>
                </div>
              );
            })}
          </section>

          <section className="rounded-[1.75rem] border border-[#d7e0ef] bg-white/85 p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]" />
                <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.evidence.searchPlaceholder} className="h-11 border-[#d7e0ef] pl-9" aria-label={t.common.search} />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-[#667085]" />
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label={t.evidence.statusFilter} className="h-11 rounded-md border border-[#d7e0ef] bg-white px-3 text-sm text-[#344054] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <option value="ALL">{t.evidence.allStatuses}</option>
                  {statuses.map((status) => <option key={status} value={status}>{t.status[status] ?? status}</option>)}
                </select>
              </div>
              <span className="text-xs text-[#667085]">{format(t.evidence.count, { count: filtered.length })}</span>
            </div>

            <div className="mt-5 space-y-3">
              {rows.length === 0 ? (
                <EmptyState icon={Library} title={t.evidence.emptyTitle} description={t.evidence.emptyDescription} action={<Button asChild variant="outline"><Link href="/research">{t.evidence.browse}</Link></Button>} />
              ) : filtered.length === 0 ? (
                <EmptyState icon={Library} title={t.common.noResults} description={t.evidence.noResults} action={<Button variant="outline" onClick={() => { setQuery(""); setStatusFilter("ALL"); }}>{t.common.removeFilters}</Button>} />
              ) : (
                filtered.map((ev) => (
                  <article key={`${ev.project_id}-${ev.id}`} className="rounded-2xl border border-[#e4e7ec] bg-[#fcfdff] p-5 transition hover:border-[#155eef]/30 hover:bg-white">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={ev.verification_status} />
                          <Link href={`/research/${ev.project_id}`} className="text-xs font-medium text-[#155eef] hover:underline">
                            {ev.project_title}
                          </Link>
                        </div>
                        <p className="mt-3 text-sm leading-relaxed text-[#101828]">{ev.excerpt}</p>
                        {ev.notes ? <p className="mt-2 text-sm text-[#667085]">{ev.notes}</p> : null}
                      </div>
                      <div className="shrink-0 rounded-xl border border-[#e4e7ec] bg-white px-3 py-2 text-xs text-[#667085] lg:max-w-[220px]">
                        <p className="font-medium text-[#344054]">{ev.location ? format(t.evidence.location, { value: ev.location }) : "—"}</p>
                      </div>
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
