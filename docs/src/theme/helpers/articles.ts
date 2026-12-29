import type { MarkdownInstance, MDXInstance } from "astro";
import { modules } from "@/content";
import {
  encryptArticleContent,
  hashArticlePassword,
} from "./crypto/article-lock-server";

interface Frontmatter {
  title?: string;
  description?: string;
  date?: string | Date;
  draft?: boolean;
  tags?: string | string[];
  categories?: string | string[];
  versions?: string[];
  keywords?: string[];
  license?: string;
  licenseLink?: string;
  password?: string;
  message?: string;
  [key: string]: unknown;
}

export type ArticleModule =
  MarkdownInstance<Frontmatter> | MDXInstance<Frontmatter>;

// Keep the selected module alongside its route. Looking it up again by slug
// could select a draft with the same filename in a different directory.
export async function publishedArticles(baseRoute: string) {
  const prefix = `./pages${baseRoute}/_contents/`;
  const entries = await Promise.all(
    Object.entries(modules)
      .filter(([path]) => path.startsWith(prefix))
      .map(async ([path, load]) => ({
        key: path.slice(prefix.length),
        entry: await load(),
      })),
  );
  return entries.filter(({ entry }) => entry.frontmatter.draft !== true);
}

export function articleDate(value: Frontmatter["date"]) {
  if (!value) return;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function articlePassword({ password }: Frontmatter) {
  return typeof password === "string" && password.trim() ? password : undefined;
}

export async function articleLock(entry: ArticleModule) {
  const password = articlePassword(entry.frontmatter);
  if (!password) return;

  // Never publish the source as a fallback when a protected article cannot
  // be compiled. An optional hint is not a prerequisite for protection.
  if (!("compiledContent" in entry)) {
    throw new Error(`Cannot lock MDX article: ${entry.file}`);
  }
  const html = await entry.compiledContent();
  if (!html) throw new Error(`Missing compiled content: ${entry.file}`);
  return {
    passwordHash: await hashArticlePassword(password),
    message: entry.frontmatter.message,
    encrypted: await encryptArticleContent(html, password),
  };
}
