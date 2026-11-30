"use client";

import Image from "next/image";
import Link from "next/link";
import { NexusLogo } from "@/components/brand/logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useI18n } from "@/i18n/provider";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();

  return (
    <div className="relative min-h-full overflow-hidden bg-void text-foreground">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_15%_20%,rgba(0,71,255,0.28),transparent_42%),radial-gradient(ellipse_at_85%_10%,rgba(0,212,255,0.18),transparent_35%),linear-gradient(160deg,#020617,#071426_50%,#020617)]" />
      <div className="nexus-grid absolute inset-0 opacity-30" />

      <div className="relative mx-auto grid min-h-[100svh] max-w-7xl lg:grid-cols-2">
        <div className="flex flex-col px-6 py-8 sm:px-10 lg:px-14">
          <div className="flex items-center justify-between gap-4">
            <NexusLogo />
            <LanguageSwitcher />
          </div>
          <div className="flex flex-1 items-center">
            <div className="w-full max-w-md py-10">{children}</div>
          </div>
          <p className="pb-4 text-xs text-white/30">
            <Link href="/" className="transition hover:text-cyan">
              ← {t.common.backToNexus}
            </Link>
          </p>
        </div>

        <div className="relative hidden items-center justify-center overflow-hidden border-l border-white/10 lg:flex">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,212,255,0.12),transparent_55%)]" />
          <div className="relative z-10 flex max-w-lg flex-col items-center px-10 text-center">
            <Image
              src="/brand/nexus-logo.png"
              alt="NEXUS"
              width={520}
              height={160}
              className="h-auto w-full max-w-md object-contain drop-shadow-[0_0_50px_rgba(0,212,255,0.3)]"
              priority
            />
            <p className="mt-8 text-xl font-medium text-white">{t.auth.authVisual}</p>
            <p className="mt-3 text-sm leading-relaxed text-white/50">{t.auth.authVisualBody}</p>
            <div className="mt-10 flex flex-wrap justify-center gap-2">
              {[
                t.nodes.research,
                t.nodes.evidence,
                t.nodes.hypothesis,
                t.nodes.critique,
                t.nodes.synthesis,
              ].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-cyan/20 bg-cyan/5 px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-cyan/90"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
