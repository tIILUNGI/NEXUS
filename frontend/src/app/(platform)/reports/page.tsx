"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Download, FileSpreadsheet, FileText, Presentation, Search, Table2 } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/i18n/provider";
import { ApiError, downloadReportPdf, downloadReportPptx, downloadReportXlsx, getResearch, listResearch, type Report, type Research } from "@/lib/api";
import { formatDate } from "@/lib/utils";

type ReportRow = Report & { project_title: string };

function exportCsv(rows: ReportRow[]) {
  const header = ["project", "title", "version", "created_at"];
  const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const lines = [header.join(","), ...rows.map((r) => [r.project_title, r.title, r.version, r.created_at].map(escape).join(","))];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "nexus-reports.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const { t, format, locale } = useI18n();
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [projects, setProjects] = useState<Research[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [downloading, setDownloading] = useState<string | null>(null);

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
        const aggregated: ReportRow[] = [];
        for (const detail of details) {
          if (!detail) continue;
          for (const report of detail.reports ?? []) {
            aggregated.push({ ...report, project_title: detail.title });
          }
        }
        aggregated.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        setRows(aggregated);
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiError ? err.detail : t.reports.loadError);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [t.reports.loadError]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((r) => [r.title, r.project_title].some((v) => v.toLowerCase().includes(needle)));
  }, [rows, query]);

  async function onDownload(projectId: string, kind: "pdf" | "pptx" | "xlsx") {
    const key = `${projectId}-${kind}`;
    setDownloading(key);
    try {
      if (kind === "pdf") await downloadReportPdf(projectId);
      if (kind === "pptx") await downloadReportPptx(projectId);
      if (kind === "xlsx") await downloadReportXlsx(projectId);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.detail : t.reports.downloadError);
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1800px] space-y-6">
      <section className="relative overflow-hidden rounded-[2rem] border border-[#d7e0ef] bg-[linear-gradient(135deg,#071426_0%,#0b1f3f_55%,#155eef_140%)] p-7 text-white sm:p-8">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(0,212,255,0.2),transparent_35%)]" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan">
              <FileText className="h-3.5 w-3.5" />
              {t.sidebar.researchReports}
            </p>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">{t.reports.title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">{t.reports.subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" className="rounded-xl bg-white/10 text-white border-white/15 hover:bg-white/15" onClick={() => exportCsv(filtered)} disabled={filtered.length === 0}>
              <FileSpreadsheet className="h-4 w-4" />
              CSV / Excel
            </Button>
          </div>
        </div>
      </section>

      {error ? <p className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}

      {loading ? (
        <div className="rounded-2xl border border-[#d7e0ef] bg-white/80 p-8 text-sm text-[#667085]">{t.reports.loading}</div>
      ) : projects.length === 0 ? (
        <EmptyState icon={Search} title={t.reports.noProjectsTitle} description={t.reports.noProjectsDescription} action={<Button asChild><Link href="/research/new">{t.reports.newInvestigation}</Link></Button>} />
      ) : rows.length === 0 ? (
        <EmptyState icon={FileText} title={t.reports.emptyTitle} description={t.reports.emptyDescription} action={<Button asChild variant="outline"><Link href="/research">{t.reports.browse}</Link></Button>} />
      ) : (
        <section className="rounded-[1.75rem] border border-[#d7e0ef] bg-white/85 p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.common.search} className="h-11 border-[#d7e0ef] pl-9" />
            </div>
            <div className="text-xs text-[#667085]">{format(t.reports.count, { count: filtered.length })}</div>
          </div>

          <div className="mt-5 space-y-3">
            {filtered.map((r) => (
              <Card key={r.id} className="border-[#d7e0ef] shadow-sm">
                <CardHeader className="pb-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <CardDescription>
                      <Link href={`/research/${r.project_id}`} className="text-[#155eef] hover:underline">{r.project_title}</Link>
                      {" · "}
                      {formatDate(r.created_at, locale)}
                    </CardDescription>
                    <CardTitle className="mt-1 text-base text-[#101828]">{r.title} · v{r.version}</CardTitle>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="outline" className="rounded-xl">
                      <Link href={`/research/${r.project_id}`}>{t.reports.openWorkspace}</Link>
                    </Button>
                    <Button size="sm" variant="outline" className="rounded-xl" onClick={() => void onDownload(r.project_id, "pdf")} disabled={downloading === `${r.project_id}-pdf`}>
                      <Download className="h-4 w-4" />
                      {downloading === `${r.project_id}-pdf` ? t.reports.downloading : "PDF"}
                    </Button>
                    <Button size="sm" variant="outline" className="rounded-xl" onClick={() => void onDownload(r.project_id, "pptx")} disabled={downloading === `${r.project_id}-pptx`}>
                      <Presentation className="h-4 w-4" />
                      {downloading === `${r.project_id}-pptx` ? t.reports.downloading : "PPTX"}
                    </Button>
                    <Button size="sm" variant="outline" className="rounded-xl" onClick={() => void onDownload(r.project_id, "xlsx")} disabled={downloading === `${r.project_id}-xlsx`}>
                      <Table2 className="h-4 w-4" />
                      {downloading === `${r.project_id}-xlsx` ? t.reports.downloading : "XLSX"}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-sm text-[#667085]">
                    {typeof r.content === "object" && r.content && "summary" in r.content
                      ? String((r.content as { summary?: unknown }).summary ?? "")
                      : t.reports.subtitle}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
