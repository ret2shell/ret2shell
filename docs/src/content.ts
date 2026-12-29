import type { ArticleModule } from "@helpers/articles";

// Relative keys let both Astro sites use the same route and document-tree logic.
export const modules = import.meta.glob<ArticleModule>(
  "./pages/*/ret2shell/*/_contents/**/*.{md,mdx}",
);
