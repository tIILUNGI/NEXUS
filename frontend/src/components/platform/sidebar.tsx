"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  FileText,
  FlaskConical,
  LayoutDashboard,
  Library,
  Network,
  PlusCircle,
  Search,
  Settings,
} from "lucide-react";
import { NexusLogo } from "@/components/brand/logo";
import { useI18n } from "@/i18n/provider";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

function initials(name?: string | null) {
  if (!name) return "N";
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function PlatformSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const { user } = useAuth();

  const nav = [
    { href: "/overview", label: t.sidebar.overview, icon: LayoutDashboard },
    { href: "/research", label: t.sidebar.myResearch, icon: Search },
    { href: "/research/new", label: t.sidebar.newInvestigation, icon: PlusCircle },
    { href: "/agents", label: t.sidebar.agentCenter, icon: Network },
    { href: "/evidence", label: t.sidebar.evidenceExplorer, icon: Library },
    { href: "/hypotheses", label: t.sidebar.hypothesisLab, icon: FlaskConical },
    { href: "/analysis", label: t.sidebar.dataAnalysis, icon: BarChart3 },
    { href: "/reports", label: t.sidebar.researchReports, icon: FileText },
    { href: "/settings", label: t.sidebar.settings, icon: Settings },
  ];

  return (
    <aside className="flex h-full w-[272px] flex-col border-r border-white/10 bg-[linear-gradient(180deg,#071426_0%,#091b33_100%)] text-white">
      <div className="flex h-[72px] items-center border-b border-white/10 px-5">
        <NexusLogo href="/overview" markClassName="h-8 sm:h-8" />
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {nav.map((item) => {
          const active =
            item.href === "/research"
              ? pathname === "/research" ||
                (pathname.startsWith("/research/") && !pathname.startsWith("/research/new"))
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                active
                  ? "bg-cyan/12 text-cyan shadow-[inset_0_0_0_1px_rgba(0,212,255,0.22)]"
                  : "text-white/58 hover:bg-white/5 hover:text-white",
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  active ? "text-cyan" : "text-white/45 group-hover:text-white/80",
                )}
              />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-white/10 p-4">
        <Link
          href="/settings"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 transition hover:border-cyan/20 hover:bg-white/[0.05]"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#155eef,#00d4ff)] text-xs font-semibold text-white">
            {initials(user?.full_name)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">
              {user?.full_name ?? t.topbar.profile}
            </p>
            <p className="truncate text-[11px] text-white/45">{user?.email}</p>
          </div>
        </Link>

        <div className="rounded-2xl border border-cyan/15 bg-gradient-to-br from-cyan/10 to-transparent p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan">
            {t.sidebar.humanAiTitle}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-white/55">{t.sidebar.humanAiBody}</p>
        </div>
      </div>
    </aside>
  );
}
