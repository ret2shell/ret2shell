import { defineConfig, passthroughImageService } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import solidJs from "@astrojs/solid-js";
import playformCompress from "@playform/compress";
import { transformerCopyButton } from "@rehype-pretty/transformers";
import tailwindcss from "@tailwindcss/vite";
import pagefind from "astro-pagefind";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeCitation from "rehype-citation";
import rehypeExternalLinks from "rehype-external-links";
import rehypeKatex from "rehype-katex";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeSlug from "rehype-slug";
import remarkGemoji from "remark-gemoji";
import remarkMath from "remark-math";
import { unified as createProcessor } from "unified";
import { remarkAlertQuote } from "./helpers/markdown/plugins/alert-quote";

export default defineConfig({
  i18n: {
    locales: ["en-us", "zh-cn"],
    defaultLocale: "zh-cn",
    routing: { prefixDefaultLocale: true },
  },
  image: { service: passthroughImageService() },
  vite: {
    plugins: [tailwindcss()],
  },
  markdown: {
    syntaxHighlight: false,
    processor: unified({
      remarkPlugins: [remarkGemoji, remarkMath, remarkAlertQuote],
      rehypePlugins: [
        // Bibliography paths are relative to each article, not the site root.
        () => (tree, file) =>
          createProcessor()
            .use(rehypeCitation, { path: file.dirname, linkCitations: true })
            .run(tree, file),
        [
          rehypeExternalLinks,
          {
            target: "_blank",
            content: [
              {
                type: "element",
                tagName: "span",
                properties: {
                  className: [
                    "icon-[fluent--open-16-regular]",
                    "text-primary",
                    "w-4",
                    "h-4",
                    "print:hidden",
                  ],
                },
                children: [],
              },
            ],
            rel: ["nofollow", "noopener", "noreferrer"],
          },
        ],
        [rehypeKatex, { strict: false }],
        [
          rehypePrettyCode,
          {
            grid: true,
            theme: { dark: "github-dark", light: "github-light" },
            keepBackground: false,
            bypassInlineCode: false,
            transformers: [
              transformerCopyButton({
                visibility: "hover",
                feedbackDuration: 3_000,
                copyIcon: "",
                successIcon: "",
              }),
            ],
          },
        ],
        rehypeSlug,
        [rehypeAutolinkHeadings, { behavior: "wrap" }],
      ],
    }),
  },
  integrations: [
    mdx(),
    solidJs(),
    playformCompress({
      CSS: {
        // CSSO 5 drops range media queries emitted by Vite 8.
        csso: false,
        lightningcss: { minify: true },
      },
    }),
    sitemap(),
    pagefind(),
  ],
});
