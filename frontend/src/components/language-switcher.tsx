"use client";

import type { Locale } from "@/i18n";
import { useI18n } from "@/i18n/provider";
import { cn } from "@/lib/utils";

type Props = {
  className?: string;
  variant?: "dark" | "light";
};

export function LanguageSwitcher({ className, variant = "dark" }: Props) {
  const { locale, setLocale, t } = useI18n();

  const options: { value: Locale; label: string }[] = [
    { value: "en", label: "EN" },
    { value: "pt", label: "PT" },
  ];

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border p-0.5 text-[11px] font-semibold tracking-wide",
        variant === "dark" ? "border-white/15 bg-white/5 text-white/50" : "border-[#d7e0ef] bg-white text-[#667085]",
        className,
      )}
      role="group"
      aria-label={t.common.language}
    >
      {options.map((opt) => {
        const active = locale === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setLocale(opt.value)}
            className={cn(
              "rounded-full px-2.5 py-1 transition",
              active
                ? variant === "dark"
                  ? "bg-cyan/20 text-cyan"
                  : "bg-[#155eef]/10 text-[#155eef]"
                : "hover:text-inherit",
            )}
            aria-pressed={active}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
