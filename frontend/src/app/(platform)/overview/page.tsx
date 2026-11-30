"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock3,
  FileText,
  FlaskConical,
  Layers3,
  PlusCircle,
  Search,
} from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useI18n } from "@/i18n/provider";
import {
  ApiError,
  listApprovals,
  listResearch,
  type Approval,
  type Research,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate, statusLabel } from "@/lib/utils";

export default function OverviewPage() {
  const { user } = useAuth();
  const { t, format, locale } = useI18n();
  const [research, setResearch] = useState<Research[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [projects, pending] = await Promise.all([listResearch(), listApprovals()]);
        if (cancelled) return;
        setResearch(projects);
        setApprovals(pending.filter((a) => a.status.toUpperCase() === "PENDING"));
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.detail : t.overview.loadError);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [t.overview.loadError]);

  const sorted = useMemo(
    () =>
      [...research].sort(
        (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
      ),
    [research],
  );

  const active = useMemo(
    () =>
      research.filter((r) =>
        ["RUNNING", "PLANNING", "AWAITING_APPROVAL", "PAUSED", "READY"].includes(
          r.status.toUpperCase(),
        ),
      ),
    [research],
  );

  const completed = useMemo(
    () => research.filter((r) => r.status.toUpperCase() === "COMPLETED"),
    [research],
  );

  const continueTarget = sorted[0] ?? null;
  const firstName = user?.full_name?.split(" ")[0] ?? t.overview.researcher;

  const stageLabel = (value: string) =>
    t.workspace.stages[value] ?? (value ? statusLabel(value) : "—");

  const operationLabel = (value: string) =>
    value === "approve_research_plan"
      ? t.workspace.approveResearchPlan
      : statusLabel(value);

  const stats = [
    {
      label: t.overview.statsTotal,
      value: research.length,
      icon: Layers3,
      tone: "bg-[#eff6ff] text-[#155eef]",
    },
    {
      label: t.overview.statsActive,
      value: active.length,
      icon: Activity,
      tone: "bg-[#ecfeff] text-[#0891b2]",
    },
    {
      label: t.overview.statsCompleted,
      value: completed.length,
      icon: CheckCircle2,
      tone: "bg-[#ecfdf3] text-[#039855]",
    },
    {
      label: t.overview.statsApprovals,
      value: approvals.length,
      icon: Clock3,
      tone: "bg-[#fff7ed] text-[#ea580c]",
    },
  ];

  const quickActions = [
    {
      href: "/research/new",
      icon: PlusCircle,
      title: t.overview.quickNew,
      body: t.overview.quickNewBody,
    },
    {
      href: "/evidence",
      icon: Search,
      title: t.overview.quickEvidence,
      body: t.overview.quickEvidenceBody,
    },
    {
      href: "/reports",
      icon: FileText,
      title: t.overview.quickReports,
      body: t.overview.quickReportsBody,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1800px] space-y-6 text-[#101828]">
      <section className="relative overflow-hidden rounded-[2rem] border border-[#d7e0ef] bg-[linear-gradient(135deg,#071426_0%,#0b1f3f_45%,#123a8f_100%)] p-8 text-white shadow-[0_24px_60px_rgba(7,20,38,0.18)] sm:p-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_15%,rgba(0,212,255,0.28),transparent_35%),radial-gradient(circle_at_15%_85%,rgba(21,94,239,0.22),transparent_30%)]" />
        <div className="relative flex flex-col gap-8 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan">
              {t.overview.command}
            </p>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
              {format(t.overview.welcome, { name: firstName })}
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">
              {t.overview.body}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {continueTarget ? (
              <Button
                asChild
                variant="secondary"
                className="rounded-xl bg-white/10 text-white border-white/15 hover:bg-white/15"
              >
                <Link href={`/research/${continueTarget.id}`}>
                  {t.overview.continueResearch}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            ) : null}
            <Button asChild variant="glow" className="rounded-xl">
              <Link href="/research/new">
                <PlusCircle className="h-4 w-4" />
                {t.overview.newInvestigation}
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {loading ? (
        <div className="rounded-2xl border border-[#d7e0ef] bg-white/80 p-8 text-sm text-[#667085]">
          {t.overview.loading}
        </div>
      ) : research.length === 0 ? (
        <section className="rounded-[2rem] border border-dashed border-[#b7c5db] bg-white/70 px-8 py-16 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#155eef]">
            {t.overview.emptyEyebrow}
          </p>
          <h2 className="mt-3 text-2xl font-semibold">{t.overview.emptyTitle}</h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-[#667085]">{t.overview.emptyBody}</p>
          <Button asChild variant="glow" className="mt-8 rounded-xl">
            <Link href="/research/new">{t.overview.startCta}</Link>
          </Button>
        </section>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-[#d7e0ef] bg-white/85 p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm text-[#667085]">{stat.label}</p>
                      <p className="mt-2 text-3xl font-semibold tracking-tight text-[#101828]">
                        {stat.value}
                      </p>
                    </div>
                    <div className={`rounded-xl p-2.5 ${stat.tone}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                </div>
              );
            })}
          </section>

          <div className="grid gap-6 xl:grid-cols-[1.65fr_1fr]">
            <section className="rounded-[1.75rem] border border-[#d7e0ef] bg-white/85 p-6 shadow-sm">
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-[#101828]">{t.overview.recentTitle}</h2>
                  <p className="text-sm text-[#667085]">{t.overview.recentSubtitle}</p>
                </div>
                <Link
                  href="/research"
                  className="text-sm font-medium text-[#155eef] hover:underline"
                >
                  {t.overview.viewAll}
                </Link>
              </div>

              {sorted.length === 0 ? (
                <p className="text-sm text-[#667085]">{t.overview.noRecent}</p>
              ) : (
                <div className="space-y-3">
                  {sorted.slice(0, 6).map((item) => (
                    <Link
                      key={item.id}
                      href={`/research/${item.id}`}
                      className="block rounded-2xl border border-[#e4e7ec] p-4 transition hover:border-[#155eef]/35 hover:bg-[#f8fbff]"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate font-medium text-[#101828]">{item.title}</p>
                            <StatusBadge status={item.status} />
                          </div>
                          <p className="mt-1 line-clamp-2 text-sm text-[#667085]">
                            {item.research_question}
                          </p>
                          <p className="mt-2 text-xs text-[#667085]">
                            {format(t.overview.stageUpdated, {
                              stage: stageLabel(item.current_stage),
                              date: formatDate(item.updated_at, locale),
                            })}
                          </p>
                        </div>
                        <div className="w-full sm:w-44">
                          <div className="mb-1 flex justify-between text-xs text-[#667085]">
                            <span>{t.research.progress}</span>
                            <span>{item.progress}%</span>
                          </div>
                          <Progress value={item.progress} />
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <div className="space-y-6">
              <section className="rounded-[1.75rem] border border-[#d7e0ef] bg-white/85 p-6 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-[#101828]">{t.overview.attention}</h2>
                  <span className="rounded-full bg-[#fff7ed] px-2.5 py-1 text-xs font-medium text-[#c2410c]">
                    {approvals.length}
                  </span>
                </div>
                {approvals.length === 0 ? (
                  <p className="text-sm text-[#667085]">{t.overview.noPending}</p>
                ) : (
                  <ul className="space-y-3">
                    {approvals.slice(0, 5).map((a) => (
                      <li key={a.id} className="rounded-2xl border border-[#e4e7ec] p-4">
                        <p className="text-sm font-medium text-[#101828]">
                          {operationLabel(a.operation)}
                        </p>
                        <p className="mt-1 text-xs text-[#667085]">
                          {formatDate(a.created_at, locale)}
                        </p>
                        <Link
                          href={`/research/${a.project_id}`}
                          className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-[#155eef] hover:underline"
                        >
                          {t.overview.reviewWorkspace}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-[1.75rem] border border-[#d7e0ef] bg-white/85 p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-[#101828]">{t.overview.quickActions}</h2>
                <div className="mt-4 space-y-3">
                  {quickActions.map((action) => {
                    const Icon = action.icon;
                    return (
                      <Link
                        key={action.href}
                        href={action.href}
                        className="flex items-start gap-3 rounded-2xl border border-[#e4e7ec] p-4 transition hover:border-[#155eef]/35 hover:bg-[#f8fbff]"
                      >
                        <div className="rounded-xl bg-[#eff6ff] p-2 text-[#155eef]">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-[#101828]">{action.title}</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-[#667085]">
                            {action.body}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
