import { publishedArticles } from "./articles";
import { buildDocTree } from "./doc-tree";

export async function documentsFor(baseRoute: string) {
  const entries = await publishedArticles(baseRoute);
  const seen = new Set<string>();
  return entries.map(({ key, entry }) => {
    const slug = key.replace(/\.mdx?$/, "").replace(/(^|\/)index$/, "");
    if (seen.has(slug))
      throw new Error(`Duplicate document: ${baseRoute}/${slug}`);
    seen.add(slug);
    return { slug, key, entry, frontmatter: entry.frontmatter };
  });
}

export async function documentPaths(baseRoute: string) {
  const documents = await documentsFor(baseRoute);
  const docTree = buildDocTree(documents, baseRoute);
  return documents.map(({ slug, entry }) => ({
    // Astro uses undefined for the root of a rest route.
    params: { slug: slug || undefined },
    props: { entry, docTree },
  }));
}
