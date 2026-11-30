"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  FileText,
  FlaskConical,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  Network,
  PlusCircle,
  Search,
  Settings,
  X,
} from "lucide-react";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/provider";
import { listResearch, type Research } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

function initials(name?: string | null) {
  if (!name) return "N";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function PlatformTopbar({ onMenu }: { onMenu?: () => void }) {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [projects, setProjects] = useState<Research[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const pageMap = useMemo(
    () => [
      { match: /^\/overview/, title: t.sidebar.overview, subtitle: t.overview.command, icon: LayoutDashboard },
      { match: /^\/research\/new/, title: t.sidebar.newInvestigation, subtitle: t.newResearch.title, icon: PlusCircle },
      { match: /^\/research\/[^/]+/, title: t.research.title, subtitle: t.common.openWorkspace, icon: Search },
      { match: /^\/research$/, title: t.sidebar.myResearch, subtitle: t.research.subtitle, icon: Search },
      { match: /^\/agents/, title: t.sidebar.agentCenter, subtitle: t.agents.subtitle, icon: Network },
      { match: /^\/evidence/, title: t.sidebar.evidenceExplorer, subtitle: t.evidence.subtitle, icon: Library },
      { match: /^\/hypotheses/, title: t.sidebar.hypothesisLab, subtitle: t.hypotheses.subtitle, icon: FlaskConical },
      { match: /^\/analysis/, title: t.sidebar.dataAnalysis, subtitle: t.analysis.subtitle, icon: BarChart3 },
      { match: /^\/reports/, title: t.sidebar.researchReports, subtitle: t.reports.subtitle, icon: FileText },
      { match: /^\/settings/, title: t.sidebar.settings, subtitle: t.settings.subtitle, icon: Settings },
    ],
    [t],
  );

  const current = pageMap.find((p) => p.match.test(pathname)) ?? pageMap[0];
  const CurrentIcon = current.icon;

  useEffect(() => {
    if (!searchOpen) return;
    let cancelled = false;
    async function load() {
      setSearchLoading(true);
      try {
        const data = await listResearch();
        if (!cancelled) setProjects(data);
      } catch {
        if (!cancelled) setProjects([]);
      } finally {
        if (!cancelled) setSearchLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [searchOpen]);

  useEffect(() => {
    setSearchOpen(false);
    setQuery("");
  }, [pathname]);

  useEffect(() => {
    if (!searchOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setSearchOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchOpen]);

  const navItems = useMemo(
    () => [
      { href: "/overview", label: t.sidebar.overview, icon: LayoutDashboard },
      { href: "/research", label: t.sidebar.myResearch, icon: Search },
      { href: "/research/new", label: t.sidebar.newInvestigation, icon: PlusCircle },
      { href: "/agents", label: t.sidebar.agentCenter, icon: Network },
      { href: "/evidence", label: t.sidebar.evidenceExplorer, icon: Library },
      { href: "/hypotheses", label: t.sidebar.hypothesisLab, icon: FlaskConical },
      { href: "/analysis", label: t.sidebar.dataAnalysis, icon: BarChart3 },
      { href: "/reports", label: t.sidebar.researchReports, icon: FileText },
      { href: "/settings", label: t.sidebar.settings, icon: Settings },
    ],
    [t],
  );

  const q = query.trim().toLowerCase();
  const filteredPages = q
    ? navItems.filter((item) => item.label.toLowerCase().includes(q))
    : navItems.slice(0, 5);
  const filteredProjects = q
    ? projects
        .filter((p) =>
          [p.title, p.research_question, p.domain].filter(Boolean).some((v) => String(v).toLowerCase().includes(q)),
        )
        .slice(0, 6)
    : projects.slice(0, 5);

  return (
    <>
      <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-[#d7e0ef]/80 bg-white/75 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d7e0ef] bg-white text-[#101828] shadow-sm lg:hidden"
            onClick={onMenu}
            aria-label={t.common.openSidebar}
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[#101828]">
              <CurrentIcon className="h-4 w-4 shrink-0 text-[#155eef]" />
              <p className="truncate text-sm font-semibold tracking-tight sm:text-base">
                {current.title}
              </p>
            </div>
            <p className="hidden truncate text-[11px] uppercase tracking-[0.18em] text-[#667085] sm:block">
              {current.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden items-center gap-2 rounded-xl border border-[#d7e0ef] bg-[#f8fafc] px-3 py-2 text-sm text-[#667085] transition hover:border-[#155eef]/30 hover:bg-white md:flex"
          >
            <Search className="h-4 w-4" />
            <span className="max-w-[180px] truncate lg:max-w-[280px]">{t.topbar.globalSearch}</span>
          </button>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#d7e0ef] bg-white text-[#475467] md:hidden"
            aria-label={t.topbar.searchTitle}
          >
            <Search className="h-4 w-4" />
          </button>

          <LanguageSwitcher variant="light" />

          <Link
            href="/settings"
            className="group hidden items-center gap-3 rounded-2xl border border-[#d7e0ef] bg-white px-2 py-1.5 pr-3 shadow-sm transition hover:border-[#155eef]/30 sm:flex"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#071426,#155eef)] text-xs font-semibold text-white">
              {initials(user?.full_name)}
            </div>
            <div className="hidden text-left md:block">
              <p className="max-w-[140px] truncate text-sm font-medium text-[#101828]">
                {user?.full_name ?? t.topbar.profile}
              </p>
              <p className="max-w-[140px] truncate text-[11px] text-[#667085]">{user?.email}</p>
            </div>
          </Link>

          <Button
            variant="outline"
            size="sm"
            className="rounded-xl border-[#d7e0ef] text-[#344054] hover:text-[#b42318]"
            onClick={() =>
              void logout().then(() => {
                window.location.href = "/sign-in";
              })
            }
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.common.signOut}</span>
          </Button>
        </div>
      </header>

      {searchOpen ? (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            className="absolute inset-0 bg-[#071426]/45 backdrop-blur-sm"
            aria-label={t.common.close}
            onClick={() => setSearchOpen(false)}
          />
          <div className="relative mx-auto mt-[8vh] w-[min(720px,calc(100%-2rem))] overflow-hidden rounded-2xl border border-[#d7e0ef] bg-white shadow-[0_30px_80px_rgba(2,6,23,0.28)]">
            <div className="flex items-center gap-3 border-b border-[#e4e7ec] px-4 py-3">
              <Search className="h-4 w-4 text-[#667085]" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.topbar.globalSearch}
                className="h-10 w-full bg-transparent text-sm text-[#101828] outline-none placeholder:text-[#98a2b3]"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded-lg p-2 text-[#667085] hover:bg-[#f2f4f7]"
                aria-label={t.common.close}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[min(70vh,560px)] overflow-y-auto p-3">
              <div className="mb-3 px-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#667085]">
                {t.topbar.pages}
              </div>
              <div className="space-y-1">
                {filteredPages.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => router.push(item.href)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[#344054] hover:bg-[#f8fafc]"
                    >
                      <Icon className="h-4 w-4 text-[#155eef]" />
                      <span className="flex-1">{item.label}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#98a2b3]" />
                    </button>
                  );
                })}
              </div>

              <div className="mb-3 mt-5 px-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#667085]">
                {t.topbar.investigations}
              </div>
              <div className="space-y-1">
                {searchLoading ? (
                  <p className="px-3 py-2 text-sm text-[#667085]">{t.common.loading}</p>
                ) : filteredProjects.length === 0 ? (
                  <p className="px-3 py-2 text-sm text-[#667085]">{t.topbar.noSearchResults}</p>
                ) : (
                  filteredProjects.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => router.push(`/research/${p.id}`)}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-[#f8fafc]",
                      )}
                    >
                      <div className="mt-0.5 rounded-lg bg-[#eff6ff] p-1.5 text-[#155eef]">
                        <Search className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[#101828]">{p.title}</p>
                        <p className="truncate text-xs text-[#667085]">{p.research_question}</p>
                      </div>
                      <span className="shrink-0 text-[11px] text-[#667085]">{p.status}</span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
