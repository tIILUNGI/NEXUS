"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PlatformSidebar } from "@/components/platform/sidebar";
import { PlatformTopbar } from "@/components/platform/topbar";
import { useI18n } from "@/i18n/provider";
import { useAuth } from "@/lib/auth";

export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/sign-in");
    }
  }, [loading, user, router]);

  // Always render `children` so the segment is part of the tree (Next.js instant
  // navigation validation drops segments whose parent returns early). The gate is
  // an overlay instead of an early return.
  const gatePending = loading || !user;

  return (
    <div className="platform-shell flex min-h-full">
      <Suspense
        fallback={
          <div className="hidden w-[272px] shrink-0 border-r border-white/10 bg-[#071426] lg:block" />
        }
      >
        <div className="hidden lg:block">
          <div className="sticky top-0 h-screen">
            <PlatformSidebar />
          </div>
        </div>
      </Suspense>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-void/60"
            aria-label={t.common.closeSidebar}
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full w-[272px] shadow-2xl">
            <Suspense fallback={<div className="h-full w-[272px] bg-[#071426]" />}>
              <PlatformSidebar onNavigate={() => setMobileOpen(false)} />
            </Suspense>
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <Suspense
          fallback={
            <div className="h-[72px] border-b border-[#d7e0ef]/80 bg-white/75 px-4 sm:px-6 lg:px-8" />
          }
        >
          <PlatformTopbar onMenu={() => setMobileOpen(true)} />
        </Suspense>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-6 xl:px-8">
          <Suspense
            fallback={
              <p className="text-sm text-muted">{t.common.loading}</p>
            }
          >
            {children}
          </Suspense>
        </main>
      </div>

      {gatePending ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#f4f7fb]">
          <div className="flex flex-col items-center gap-3">
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-[#c7d7f0] border-t-[#155eef]" />
            <p className="text-sm font-medium tracking-[0.18em] text-[#667085] uppercase">
              {loading ? t.topbar.initializing : t.topbar.redirecting}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
