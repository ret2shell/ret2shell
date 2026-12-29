import { glob } from "node:fs/promises";
import { documentsFor } from "./documents";
import type { Locale } from "./i18n";

async function nonBlogRoutes(locale: Locale) {
  const routes = new Set<string>();
  const cwd = `src/pages/${locale}`;
  for await (const file of glob("**/*.astro", { cwd, exclude: ["**/_*/**"] })) {
    const route = file.replaceAll("\\", "/").replace(/\.astro$/, "");
    if (route.endsWith("/[...slug]")) {
      const section = route.slice(0, -"/[...slug]".length);
      const docs = await documentsFor(`/${locale}/${section}`);
      for (const { slug } of docs) {
        routes.add(slug ? `${section}/${slug}` : section);
      }
    } else if (!route.includes("[")) {
      routes.add(route.replace(/(^|\/)index$/, ""));
    }
  }
  return routes;
}

export async function listMissingNonBlogRoutes(
  locale: Locale,
  fallbackLocale: Locale,
) {
  const [localized, fallback] = await Promise.all([
    nonBlogRoutes(locale),
    nonBlogRoutes(fallbackLocale),
  ]);
  return [...fallback].filter((route) => !localized.has(route)).sort();
}
