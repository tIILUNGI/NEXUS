export const locales = ["en", "pt"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

export const storageKey = "nexus_locale";

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "pt";
}
