const localeList = ["zh-cn", "en-us"] as const;
const defaultLocale = "zh-cn";

type Locale = (typeof localeList)[number];

const fallbackLocaleMap = {
  en: "en-us",
  zh: "zh-cn",
} as const satisfies Record<string, Locale>;

function normalizeLocale(locale: string) {
  return locale.replace(/_/g, "-").toLowerCase();
}

function hasLocale(locale: unknown): locale is Locale {
  return typeof locale === "string" && localeList.includes(locale as Locale);
}

function resolveLocale(locale: string | null | undefined): Locale | undefined {
  if (!locale) {
    return undefined;
  }

  const normalizedLocale = normalizeLocale(locale);

  if (hasLocale(normalizedLocale)) {
    return normalizedLocale;
  }

  const language = normalizedLocale.split("-")[0];

  if (language in fallbackLocaleMap) {
    return fallbackLocaleMap[language as keyof typeof fallbackLocaleMap];
  }

  return undefined;
}

function pickPreferredLocale(
  locales: Iterable<string | null | undefined>,
  fallback: Locale = defaultLocale,
): Locale {
  for (const locale of locales) {
    const resolvedLocale = resolveLocale(locale);

    if (resolvedLocale) {
      return resolvedLocale;
    }
  }

  return fallback;
}

export {
  defaultLocale,
  hasLocale,
  localeList,
  normalizeLocale,
  pickPreferredLocale,
  resolveLocale,
  type Locale,
};
