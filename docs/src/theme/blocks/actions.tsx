import {
  initThemeSwitcher,
  setLocale,
  themeStore,
  toggleColorScheme,
} from "@storage/theme";
import {
  ARTICLE_LOCK_STATUS_EVENT,
  clearCurrentArticlePasswordSha,
  syncCurrentArticleLockStatus,
  type ArticleLockStatus,
} from "@storage/article-locks";
import Popover from "@widgets/popover";
import type { Locale } from "@helpers/i18n";
import { useLocation } from "@helpers/location";
import Modal from "@widgets/modal";
import clsx from "clsx";
import {
  createEffect,
  createMemo,
  createSignal,
  onSettled,
  Show,
} from "solid-js";

type PagefindModule = {
  init(): Promise<void>;
  search(
    query: string,
    options: { filters: { scope: string } },
  ): Promise<{ results: Array<{ data(): Promise<PagefindResult> }> }>;
};

type PagefindResult = {
  url: string;
  excerpt: string;
  meta: {
    title: string;
    image?: string;
  };
  sub_results?: Array<{
    title: string;
    url: string;
    excerpt: string;
  }>;
};

const pagefindUrl = "/pagefind/pagefind.js";
let pagefindReady: Promise<PagefindModule> | undefined;

function loadPagefind() {
  return (pagefindReady ??= import(/* @vite-ignore */ pagefindUrl)
    .then(async (pagefind: PagefindModule) => {
      await pagefind.init();
      return pagefind;
    })
    .catch((error) => {
      pagefindReady = undefined;
      throw error;
    }));
}

export default function () {
  initThemeSwitcher();
  const { location } = useLocation();
  const pathArr = createMemo(() =>
    location().pathname.split("/").filter(Boolean),
  );
  const locale = createMemo(() => pathArr()[0] as Locale);
  const scope = createMemo(() => pathArr()[1] || "global");
  const subPath = createMemo(() => pathArr().slice(1).join("/"));
  const [searchText, setSearchText] = createSignal("");
  const [results, setResults] = createSignal<PagefindResult[]>([]);
  const [searchState, setSearchState] = createSignal<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [articleLockStatus, setArticleLockStatus] =
    createSignal<ArticleLockStatus>({
      locked: false,
      unlocked: false,
    });

  const i18n = {
    relockArticle: {
      "zh-cn": "重新锁定文章",
      "en-us": "Relock article",
    },
    searchPlaceholder: {
      "zh-cn": "搜索内容...",
      "en-us": "Search...",
    },
    noResults: {
      "zh-cn": "什么也没有找到...",
      "en-us": "Nothing found...",
    },
  };

  let searchId = 0;

  function resetSearch() {
    searchId++;
    setResults([]);
    setSearchState("idle");
  }

  createEffect(scope, resetSearch, { defer: true });

  async function search(query: string) {
    const id = ++searchId;
    const filters = { scope: scope() };
    setResults([]);
    setSearchState("loading");
    try {
      const pagefind = await loadPagefind();
      if (id !== searchId) return;
      const response = await pagefind.search(query, { filters });
      if (id !== searchId) return;
      const shown = await Promise.all(
        response.results.slice(0, 5).map((result) => result.data()),
      );
      if (id !== searchId) return;
      setResults(shown);
      setSearchState("ready");
    } catch (error) {
      if (id !== searchId) return;
      console.error("Pagefind search failed", error);
      setSearchState("error");
    }
  }

  onSettled(() => {
    setArticleLockStatus(syncCurrentArticleLockStatus());

    const onArticleLockStatus = (event: Event) => {
      const detail = (event as CustomEvent<ArticleLockStatus>).detail;
      setArticleLockStatus(detail ?? syncCurrentArticleLockStatus());
    };

    window.addEventListener(ARTICLE_LOCK_STATUS_EVENT, onArticleLockStatus);

    return () => {
      searchId++;
      window.removeEventListener(
        ARTICLE_LOCK_STATUS_EVENT,
        onArticleLockStatus,
      );
    };
  });

  const languageMenu = (widthClass: string, withBorder: boolean = false) => (
    <div
      class={clsx(
        "flex flex-col space-y-1",
        widthClass,
        withBorder && "card p-1",
      )}
    >
      <a
        class={clsx("btn", locale() === "zh-cn" && "text-primary")}
        href={`/zh-cn/${subPath()}`}
        onClick={() => setLocale("zh-cn")}
      >
        简体中文
      </a>
      <a
        class={clsx("btn", locale() === "en-us" && "text-primary")}
        href={`/en-us/${subPath()}`}
        onClick={() => setLocale("en-us")}
      >
        English
      </a>
    </div>
  );

  const themeToggleIcon = () => (
    <span
      class={clsx(
        themeStore.colorScheme === "light"
          ? "icon-[fluent--weather-sunny-20-regular] rotate-180"
          : "icon-[fluent--weather-moon-20-regular]",
        "h-5 w-5 transition-transform duration-500",
      )}
    />
  );

  const actionButtons = () => (
    <>
      <Show when={articleLockStatus().locked && articleLockStatus().unlocked}>
        <button
          type="button"
          class="btn btn-square"
          onClick={async () => {
            await clearCurrentArticlePasswordSha();
            window.location.reload();
          }}
          title={i18n.relockArticle[locale()]}
        >
          <span class="icon-[fluent--lock-open-20-regular] h-5 w-5" />
        </button>
      </Show>
      <Modal
        class="btn-square"
        aria-label={i18n.searchPlaceholder[locale()]}
        btnContent={<span class="icon-[fluent--search-20-regular] h-5 w-5" />}
      >
        <form
          class="flex flex-row space-x-2"
          aria-busy={searchState() === "loading" ? "true" : "false"}
          onSubmit={(e) => {
            e.preventDefault();
            const query = new FormData(e.currentTarget).get("search");
            if (typeof query === "string" && query.trim()) void search(query);
          }}
        >
          <div class="card flex h-12 flex-1 items-center px-4">
            <input
              name="search"
              class="h-10 min-w-64 flex-1"
              placeholder={i18n.searchPlaceholder[locale()]}
              required
              value={searchText()}
              onInput={(e) => {
                setSearchText(e.currentTarget.value);
                resetSearch();
              }}
            />
          </div>
          <div class="card p-1">
            <button
              class="btn btn-square"
              type="submit"
              aria-label={i18n.searchPlaceholder[locale()]}
              disabled={searchState() === "loading"}
            >
              <span
                class={clsx(
                  "h-5 w-5",
                  searchState() === "loading"
                    ? "icon-[fluent--spinner-ios-20-regular] animate-spin"
                    : searchState() === "error"
                      ? "icon-[fluent--warning-20-regular] text-error"
                      : "icon-[fluent--search-20-regular]",
                )}
              />
            </button>
          </div>
        </form>
        <div class="flex flex-col space-y-2 overflow-auto pt-2">
          {searchState() === "ready" && results().length === 0 && (
            <div class="p-12 opacity-60">{i18n.noResults[locale()]}</div>
          )}
          {results().map((result) => (
            <div class="p-4">
              <a
                href={result.url}
                class="border-layer-content/20 flex items-center space-x-2 border-b py-2 font-bold"
              >
                <span class="icon-[fluent--document-20-regular] h-5 w-5" />
                <span>{result.meta.title}</span>
              </a>
              {result.sub_results?.map((sub) => (
                <div class="ml-4">
                  <a
                    href={sub.url}
                    class="flex items-center space-x-2 py-2 font-semibold"
                  >
                    <span class="icon-[fluent--bookmark-add-20-regular] h-5 w-5" />
                    <span>{sub.title}</span>
                  </a>
                  <div class="pb-2 opacity-60">
                    <p innerHTML={sub.excerpt} />
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </Modal>
      <button
        type="button"
        class="btn btn-square"
        onClick={toggleColorScheme}
        title="Toggle Theme"
      >
        {themeToggleIcon()}
      </button>
    </>
  );

  return (
    <>
      <div class="card hidden items-center space-x-1 p-1 md:flex">
        {actionButtons()}
        <Popover
          class="btn btn-square"
          btnContent={
            <span class="icon-[fluent--local-language-20-regular] h-5 w-5" />
          }
          direction="br"
        >
          {languageMenu("w-48", true)}
        </Popover>
      </div>

      <div class="card flex items-center space-x-1 p-1 md:hidden">
        <Popover
          class="btn btn-square"
          btnContent={
            <span class="icon-[fluent--more-vertical-20-regular] h-5 w-5" />
          }
          direction="br"
        >
          <div class="card w-36 space-y-1 p-1">
            <div class="flex items-center justify-between space-x-1">
              {actionButtons()}
            </div>
            {languageMenu("w-full")}
          </div>
        </Popover>
      </div>
    </>
  );
}
