"use client";

import Link from "next/link";
import { NexusLogo } from "@/components/brand/logo";
import { useI18n } from "@/i18n/provider";

export function MarketingFooter() {
  const { t } = useI18n();

  const columns = [
    {
      title: t.footer.product,
      links: [
        { href: "#platform", label: t.nav.platform },
        { href: "#capabilities", label: t.nav.capabilities },
        { href: "/research/new", label: t.footer.startInvestigation },
      ],
    },
    {
      title: t.footer.research,
      links: [
        { href: "#research", label: t.footer.useCases },
        { href: "#how-it-works", label: t.nav.howItWorks },
        { href: "#about", label: t.nav.about },
      ],
    },
    {
      title: t.footer.legal,
      links: [
        { href: "#", label: t.footer.privacy },
        { href: "#", label: t.footer.terms },
        { href: "#", label: t.footer.contact },
      ],
    },
  ];

  return (
    <footer className="border-t border-white/10 bg-[#01040d]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-8">
        <div>
          <NexusLogo showTagline />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/45">{t.footer.blurb}</p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan">{col.title}</p>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-sm text-white/50 transition hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/8">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-white/35 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>{t.footer.copyright}</p>
          <p className="tracking-[0.18em] uppercase">{t.footer.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
