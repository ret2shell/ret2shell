import assert from "node:assert/strict";
import { existsSync, globSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { parseFrontmatter } from "@astrojs/markdown-remark";

const page = (route) => readFileSync(`dist/${route}/index.html`, "utf8");

test("only Ret2Shell is published, without the personal site header", () => {
  for (const locale of ["zh-cn", "en-us"]) {
    const root = `${locale}/ret2shell`;
    assert.ok(page(locale).includes(`url=/${root}/`));
    for (const route of [
      root,
      `${root}/license`,
      `${root}/references/account`,
    ]) {
      const html = page(route);
      assert.match(html, /<header[^>]*>[\s\S]*?src="?\/ret2shell\.svg/);
      assert.doesNotMatch(
        html,
        /\/(?:favicon\.svg|rx\.webp)|Reverier's Digital Industries/,
      );
    }
    for (const file of globSync(`${locale}/**/*.html`, { cwd: "dist" })) {
      const path = file.replaceAll("\\", "/");
      assert.ok(
        path === `${locale}/index.html` || path.startsWith(`${root}/`),
        path,
      );
    }
  }
});

test("published Markdown and MDX are routed and indexed; missing English pages redirect", () => {
  const published = new Set();
  for (const file of globSync("*/ret2shell/*/_contents/**/*.{md,mdx}", {
    cwd: "src/pages",
  })) {
    const { frontmatter } = parseFrontmatter(
      readFileSync(`src/pages/${file}`, "utf8"),
    );
    if (frontmatter.draft === true) continue;
    const route = file
      .replaceAll("\\", "/")
      .replace("/_contents/", "/")
      .replace(/\.mdx?$/, "")
      .replace(/\/index$/, "");
    assert.ok(!published.has(route), route);
    published.add(route);
    const html = page(route);
    assert.match(html, /data-pagefind-body/, route);
    assert.match(
      html,
      /<meta [^>]*content="?ret2shell"?[^>]*data-pagefind-filter/,
      route,
    );
  }
  assert.ok(published.size > 0);
  for (const route of published) {
    const translation = route.replace(/^zh-cn\//, "en-us/");
    if (!published.has(translation))
      assert.ok(page(translation).includes(`0;url=/${route}`), translation);
  }
});

test("search, sitemap and branding assets exist", () => {
  for (const file of [
    "pagefind/pagefind.js",
    "pagefind/pagefind-entry.json",
    "sitemap-index.xml",
    "ret2shell.svg",
    "fires-blurry.webp",
  ]) {
    assert.ok(existsSync(`dist/${file}`), file);
  }
});
