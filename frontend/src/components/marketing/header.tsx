"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { NexusLogo } from "@/components/brand/logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useI18n } from "@/i18n/provider";
import { cn } from "@/lib/utils";

export function MarketingHeader() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const links = [
    { href: "#platform", label: t.nav.platform },
    { href: "#how-it-works", label: t.nav.howItWorks },
    { href: "#capabilities", label: t.nav.capabilities },
    { href: "#research", label: t.nav.research },
    { href: "#about", label: t.nav.about },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled ? "border-b border-white/10 bg-[#020617]/80 backdrop-blur-xl" : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <NexusLogo />

        <nav className="hidden items-center gap-8 lg:flex" translate="no">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm text-white/55 transition-colors hover:text-white"
              suppressHydrationWarning
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <LanguageSwitcher />
          <Link
            href="/sign-in"
            className="rounded-full px-4 py-2 text-sm text-white/70 transition hover:text-white"
          >
            {t.common.signIn}
          </Link>
          <Link href="/register" className="nexus-cta rounded-full px-5 py-2.5 text-sm font-medium">
            {t.common.getStarted}
          </Link>
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={t.common.toggleMenu}
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {open ? (
        <div className="border-t border-white/10 bg-[#020617]/95 px-4 py-5 backdrop-blur-xl lg:hidden">
          <nav className="flex flex-col gap-3">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm text-white/70"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </a>
            ))}
            <div className="pt-2">
              <LanguageSwitcher />
            </div>
            <Link href="/sign-in" className="text-sm text-white/70" onClick={() => setOpen(false)}>
              {t.common.signIn}
            </Link>
            <Link
              href="/register"
              className="nexus-cta mt-1 inline-flex justify-center rounded-full px-5 py-2.5 text-sm font-medium"
              onClick={() => setOpen(false)}
            >
              {t.common.getStarted}
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
