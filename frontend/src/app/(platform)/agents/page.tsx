"use client";

import { useEffect, useState } from "react";
import {
  Blocks,
  BrainCircuit,
  CheckCircle2,
  FileSearch,
  FlaskConical,
  Network,
  ShieldAlert,
  Workflow,
} from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/i18n/provider";
import { ApiError, listAgents, type AgentInfo } from "@/lib/api";
import { cn } from "@/lib/utils";

const AGENT_META: Record<
  string,
  { icon: typeof Network; accent: string; bg: string; border: string }
> = {
  research: { icon: FileSearch, accent: "text-[#155eef]", bg: "bg-[#eff6ff]", border: "border-[#bfd4ff]" },
  evidence: { icon: CheckCircle2, accent: "text-[#0891b2]", bg: "bg-[#ecfeff]", border: "border-[#a5f3fc]" },
  hypothesis: { icon: FlaskConical, accent: "text-[#7c3aed]", bg: "bg-[#f5f3ff]", border: "border-[#ddd6fe]" },
  data_scientist: { icon: BrainCircuit, accent: "text-[#039855]", bg: "bg-[#ecfdf3]", border: "border-[#a7f3d0]" },
  critical_review: { icon: ShieldAlert, accent: "text-[#ea580c]", bg: "bg-[#fff7ed]", border: "border-[#fed7aa]" },
  synthesis: { icon: Blocks, accent: "text-[#c026d3]", bg: "bg-[#fdf4ff]", border: "border-[#f5d0fe]" },
};

const PIPELINE_ORDER = ["research", "evidence", "hypothesis", "data_scientist", "critical_review", "synthesis"];

export default function AgentsPage() {
  const { t, format } = useI18n();
  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await listAgents();
        if (!cancelled) setAgents(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.detail : t.agents.loadError);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [t.agents.loadError]);

  const ordered = [...agents].sort((a, b) => {
    const ai = PIPELINE_ORDER.indexOf(a.agent_type);
    const bi = PIPELINE_ORDER.indexOf(b.agent_type);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });

  return (
    <div className="mx-auto w-full max-w-[1800px] space-y-6">
      <section className="relative overflow-hidden rounded-[2rem] border border-[#d7e0ef] bg-[linear-gradient(135deg,#071426_0%,#0b1f3f_50%,#155eef_135%)] p-7 text-white sm:p-8">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(0,212,255,0.2),transparent_35%)]" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan">
              <Workflow className="h-3.5 w-3.5" />
              {t.sidebar.agentCenter}
            </p>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">{t.agents.title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">
              {t.agents.subtitle}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 backdrop-blur">
            <p className="text-[11px] uppercase tracking-[0.2em] text-white/50">{t.agents.title}</p>
            <p className="mt-1 text-3xl font-semibold">{agents.length}</p>
            <p className="text-xs text-white/60">{format(t.agents.count, { count: agents.length })}</p>
          </div>
        </div>
      </section>

      {error ? (
        <p className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {loading ? (
        <div className="rounded-2xl border border-[#d7e0ef] bg-white/80 p-8 text-sm text-[#667085]">
          {t.agents.loading}
        </div>
      ) : agents.length === 0 ? (
        <EmptyState icon={Network} title={t.agents.emptyTitle} description={t.agents.emptyDescription} />
      ) : (
        <>
          <section className="rounded-[1.75rem] border border-[#d7e0ef] bg-white/85 p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex items-center gap-2 text-sm font-medium text-[#344054]">
              <Workflow className="h-4 w-4 text-[#155eef]" />
              {t.landing.howTitle}
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {ordered.map((agent, index) => {
                const meta = AGENT_META[agent.agent_type] ?? { icon: Network, accent: "text-[#155eef]", bg: "bg-[#eff6ff]", border: "border-[#d7e0ef]" };
                const Icon = meta.icon;
                return (
                  <div key={agent.agent_type} className="relative rounded-2xl border border-[#e4e7ec] bg-[#f8fafc] p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className={cn("rounded-xl p-2", meta.bg, meta.accent)}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="text-[11px] font-semibold text-[#98a2b3]">0{index + 1}</span>
                    </div>
                    <p className="text-sm font-medium text-[#101828]">{agent.name}</p>
                    <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-[#667085]">
                      {agent.agent_type.replaceAll("_", " ")}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {ordered.map((agent) => {
              const meta = AGENT_META[agent.agent_type] ?? { icon: Network, accent: "text-[#155eef]", bg: "bg-[#eff6ff]", border: "border-[#d7e0ef]" };
              const Icon = meta.icon;
              return (
                <Card
                  key={agent.agent_type}
                  className={cn("border-[#d7e0ef] bg-white/90 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md", meta.border)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className={cn("rounded-2xl p-3", meta.bg, meta.accent)}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="rounded-full border border-[#e4e7ec] bg-[#f8fafc] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-[#667085]">
                        {agent.agent_type.replaceAll("_", " ")}
                      </span>
                    </div>
                    <CardTitle className="mt-4 text-lg text-[#101828]">{agent.name}</CardTitle>
                    <CardDescription className="text-[#667085]">
                      {t.agents.specialization}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-[#475467]">{agent.specialization}</p>
                    <div className="mt-4 flex items-center gap-2 text-xs text-[#039855]">
                      <span className="h-2 w-2 rounded-full bg-[#039855]" />
                      {t.status.READY ?? "Ready"}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}
