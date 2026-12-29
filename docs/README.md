# Ret2Shell documentation

This is a standalone Astro site. From the repository root, with Node.js >= 22.23.4 and the pnpm version in `docs/package.json`:

```sh
pnpm -C docs install --frozen-lockfile
pnpm -C docs dev
```

Open <http://localhost:4321/>. No Rust services, `web/` dependencies, GitHub credentials or wootec checkout are needed. The site uses its own lockfile and Solid runtime. For a production build set `DOCS_SITE` to your site's origin (default: `http://localhost:4321/`). Serve `docs/dist/` at the domain root.

```sh
pnpm -C docs check
pnpm -C docs build
pnpm -C docs test:build
pnpm -C docs preview
```

Use `preview` to test Pagefind after building. `/` picks the saved or browser language. Both sites use `/{zh-cn,en-us}/ret2shell/...` so links, anchors and search scopes work unchanged.

## Editing

- Add Markdown or MDX to `src/pages/<locale>/ret2shell/<section>/_contents/`. A directory's `index.md` is its landing page. Keep both language trees and existing slugs in sync. `draft: true` excludes an article; missing English translations redirect to Chinese.
- Edit API data in `src/widgets/api-reference/spec/` and the associated MDX pages under `references/`. Edit screenshots in `src/shared/ret2shell/`, home pages in `src/blocks/landing/` and the section menu in `src/blocks/navigation.tsx`.
- `src/content.ts` exports the document modules consumed directly by [wootec](https://github.com/Reverier-Xu/wootec). The two sites render their own route wrappers and headers. New sections (not individual articles) also need corresponding routes in wootec.
- `src/theme/` and `public/fires-blurry.webp` are a checked-in snapshot of the shared wootec theme. Make shared changes in wootec and run `pnpm sync:wootec-theme /path/to/ret2shell/docs` from the wootec root. Review the diff and rebuild both sites. Never copy the host's environment files.
