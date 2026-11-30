"use client";

import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  GitBranch,
  ShieldCheck,
  Layers,
  Telescope,
  Waves,
} from "lucide-react";
import { HeroConstellation } from "@/components/marketing/hero-constellation";
import { useI18n } from "@/i18n/provider";

const CAP_ICONS = [GitBranch, Telescope, ShieldCheck, Waves];

export default function LandingPage() {
  const { t } = useI18n();

  return (
    <div className="bg-void text-foreground">
      <section className="relative min-h-[100svh] overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_0%,rgba(0,71,255,0.35),transparent_45%),radial-gradient(ellipse_at_90%_20%,rgba(0,212,255,0.22),transparent_40%),linear-gradient(180deg,#020617_0%,#071426_55%,#020617_100%)]" />
        <div className="nexus-grid absolute inset-0 opacity-40" />
        <div className="absolute -left-24 top-24 h-72 w-72 animate-drift rounded-full nexus-glow-orb" />
        <div
          className="absolute bottom-10 right-0 h-80 w-80 animate-drift rounded-full nexus-glow-orb"
          style={{ animationDelay: "2s" }}
        />

        <div className="relative mx-auto grid min-h-[100svh] max-w-7xl items-center gap-10 px-4 pb-16 pt-28 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:pt-24">
          <div className="animate-fade-up">
            <p className="mb-5 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.28em] text-cyan">
              <Layers className="h-3.5 w-3.5" />
              {t.landing.eyebrow}
            </p>

            <Image
              src="/brand/nexus-logo.png"
              alt="NEXUS"
              width={720}
              height={200}
              className="h-auto w-full max-w-lg object-contain"
              priority
            />

            <h1 className="sr-only">{t.landing.srTitle}</h1>

            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/65 sm:text-xl">
              {t.landing.heroBody}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/register"
                className="nexus-cta inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold"
              >
                {t.landing.startInvestigation}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="#platform"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-3.5 text-sm text-white/80 backdrop-blur transition hover:border-cyan/40 hover:text-white"
              >
                {t.landing.explorePlatform}
              </Link>
            </div>

            <p className="mt-8 text-[11px] uppercase tracking-[0.32em] text-white/35">
              {t.landing.tagline}
            </p>
          </div>

          <div className="animate-fade-up" style={{ animationDelay: "120ms" }}>
            <HeroConstellation />
          </div>
        </div>
      </section>

      <section id="about" className="relative bg-[#f4f7fb] text-foreground-inverse">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8 lg:py-28">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-electric">
              {t.landing.fracture}
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              {t.landing.problemTitle}
            </h2>
            <p className="mt-5 text-base leading-relaxed text-[#475467]">{t.landing.problemBody}</p>
            <ul className="mt-8 space-y-3 text-sm text-[#344054]">
              {t.landing.problemPoints.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="mt-1 h-2 w-2 rounded-full bg-cyan shadow-[0_0_10px_#00D4FF]" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative overflow-hidden rounded-[2rem] bg-void p-8 text-white shadow-[0_30px_80px_rgba(2,6,23,0.35)]">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(0,212,255,0.25),transparent_45%)]" />
            <div className="relative">
              <p className="text-xs uppercase tracking-[0.24em] text-cyan">{t.landing.transversalOs}</p>
              <p className="mt-4 text-2xl font-semibold leading-snug">{t.landing.transversalTitle}</p>
              <p className="mt-4 text-sm leading-relaxed text-white/60">{t.landing.transversalBody}</p>
              <Link
                href="/register"
                className="nexus-cta mt-8 inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium"
              >
                {t.landing.enterOs}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="relative overflow-hidden py-24">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(21,94,239,0.12),transparent_60%)]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan">
              {t.landing.howEyebrow}
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              {t.landing.howTitle}
            </h2>
          </div>

          <div className="mt-14 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {t.landing.pipeline.map((item) => (
              <div
                key={item.step}
                className="nexus-glass group relative overflow-hidden rounded-3xl p-6 transition duration-300 hover:border-cyan/35"
              >
                <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-cyan/10 blur-2xl transition group-hover:bg-cyan/20" />
                <p className="font-mono text-xs text-cyan">{item.step}</p>
                <h3 className="mt-3 text-lg font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/55">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="capabilities" className="px-4 pb-24 sm:px-6 lg:px-8">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] border border-cyan/15 bg-[linear-gradient(160deg,#071426_0%,#0b1224_45%,#020617_100%)] px-6 py-16 sm:px-10 lg:px-14">
          <div className="absolute inset-y-0 left-0 w-px bg-gradient-to-b from-transparent via-cyan/50 to-transparent" />
          <div className="absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-[#0047FF]/50 to-transparent" />
          <div className="relative mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan">
              {t.landing.capsEyebrow}
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              {t.landing.capsTitle}
            </h2>
          </div>

          <div className="relative mt-14 grid gap-5 lg:grid-cols-4">
            {t.landing.capabilities.map((cap, i) => {
              const Icon = CAP_ICONS[i] ?? GitBranch;
              return (
                <div
                  key={cap.title}
                  className={
                    i === 0
                      ? "nexus-glass rounded-3xl p-6"
                      : "rounded-3xl border border-white/8 bg-white/[0.02] p-6 transition hover:border-cyan/25 hover:bg-white/[0.04]"
                  }
                >
                  <Icon className="h-5 w-5 text-cyan" />
                  <h3 className="mt-5 text-base font-semibold">{cap.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/50">{cap.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="platform" className="pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan">
                {t.landing.platformEyebrow}
              </p>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                {t.landing.platformTitle}
              </h2>
            </div>
            <p className="max-w-md text-sm text-white/50">{t.landing.platformBody}</p>
          </div>

          <div className="nexus-glass overflow-hidden rounded-[2rem]">
            <div className="flex items-center gap-2 border-b border-white/10 px-5 py-3">
              <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
              <span className="h-2.5 w-2.5 rounded-full bg-cyan/70" />
              <span className="ml-3 text-xs text-white/40">{t.landing.previewLabel}</span>
            </div>
            <div className="grid lg:grid-cols-[220px_1fr]">
              <div className="border-b border-white/10 p-4 lg:border-b-0 lg:border-r">
                {t.landing.tabs.map((item, idx) => (
                  <div
                    key={item}
                    className={
                      idx === 2
                        ? "mb-1 rounded-xl bg-cyan/15 px-3 py-2 text-sm text-cyan"
                        : "mb-1 rounded-xl px-3 py-2 text-sm text-white/45"
                    }
                  >
                    {item}
                  </div>
                ))}
              </div>
              <div className="space-y-4 p-5 sm:p-8">
                <p className="text-xs uppercase tracking-[0.2em] text-cyan">{t.landing.activeAgents}</p>
                <p className="text-xl font-medium">{t.landing.previewAgent}</p>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-electric to-cyan" />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {t.landing.previewStats.map((stat) => (
                    <div
                      key={stat}
                      className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white/70"
                    >
                      {stat}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="research" className="border-y border-white/10 bg-[#050b18] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan">
            {t.landing.domainsEyebrow}
          </p>
          <h2 className="mt-4 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
            {t.landing.domainsTitle}
          </h2>
          <div className="mt-10 flex flex-wrap gap-3">
            {t.landing.domains.map((item) => (
              <span
                key={item}
                className="rounded-full border border-white/10 bg-white/[0.03] px-5 py-2.5 text-sm text-white/70"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden py-28">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,212,255,0.16),transparent_55%)]" />
        <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/nexus-mark.svg"
            alt=""
            width={88}
            height={88}
            className="mx-auto mb-8 h-16 w-16 object-contain drop-shadow-[0_0_30px_rgba(0,212,255,0.45)]"
          />
          <h2 className="text-3xl font-semibold tracking-tight sm:text-5xl">{t.landing.finalTitle}</h2>
          <p className="mx-auto mt-5 max-w-xl text-base text-white/55">{t.landing.finalBody}</p>
          <Link
            href="/register"
            className="nexus-cta mt-10 inline-flex items-center gap-2 rounded-full px-8 py-4 text-sm font-semibold"
          >
            {t.landing.finalCta}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
