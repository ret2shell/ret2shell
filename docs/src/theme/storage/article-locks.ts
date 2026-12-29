import { sha256Hex } from "@helpers/crypto/hash";

export const ARTICLE_LOCKS_STORAGE_KEY = "article-locks";
export const ARTICLE_LOCK_STATUS_EVENT = "article-lock-status";

export interface ArticleLockStatus {
  locked: boolean;
  unlocked: boolean;
}

type ArticleLocksStore = Record<string, string>;

const hasBrowser = () =>
  typeof window !== "undefined" && typeof document !== "undefined";

const normalizeArticleLockUri = (value: string) => {
  const base = hasBrowser() ? window.location.origin : "https://wootec.local";
  const url = new URL(value, base);
  return `${url.origin}${url.pathname}`;
};

const getArticleLockIndex = (value: string) =>
  sha256Hex(normalizeArticleLockUri(value));

const getCurrentArticleLockUri = () =>
  normalizeArticleLockUri(window.location.href);

const readArticleLocks = (): ArticleLocksStore => {
  if (!hasBrowser()) return {};

  try {
    const raw = window.localStorage.getItem(ARTICLE_LOCKS_STORAGE_KEY);
    if (!raw) return {};

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    return Object.fromEntries(
      Object.entries(parsed).filter((entry): entry is [string, string] => {
        const [, value] = entry;
        return typeof value === "string";
      }),
    );
  } catch {
    return {};
  }
};

const writeArticleLocks = (locks: ArticleLocksStore) => {
  if (!hasBrowser()) return;

  try {
    if (Object.keys(locks).length === 0) {
      window.localStorage.removeItem(ARTICLE_LOCKS_STORAGE_KEY);
      return;
    }

    window.localStorage.setItem(
      ARTICLE_LOCKS_STORAGE_KEY,
      JSON.stringify(locks),
    );
  } catch {
    return;
  }
};

const getArticleLockRoot = () => document.documentElement;

const isCurrentArticleProtected = () =>
  hasBrowser() &&
  document.querySelector(".article[data-locked='true']") !== null;

const readCurrentArticleLockStatus = (): ArticleLockStatus => {
  if (!hasBrowser()) {
    return { locked: false, unlocked: false };
  }

  const root = getArticleLockRoot();
  const locked =
    root.dataset.articleLocked === "true" || isCurrentArticleProtected();
  const unlocked = locked && root.dataset.articleUnlocked === "true";

  return { locked, unlocked };
};

export const syncCurrentArticleLockStatus = () => {
  if (!hasBrowser()) {
    return { locked: false, unlocked: false };
  }

  const detail = readCurrentArticleLockStatus();
  const root = getArticleLockRoot();

  root.dataset.articleLocked = detail.locked ? "true" : "false";
  root.dataset.articleUnlocked = detail.unlocked ? "true" : "false";

  return detail;
};

export const setCurrentArticleLockStatus = (unlocked: boolean) => {
  if (!hasBrowser()) {
    return { locked: false, unlocked: false };
  }

  const detail = {
    locked: isCurrentArticleProtected(),
    unlocked: isCurrentArticleProtected() && unlocked,
  };
  const root = getArticleLockRoot();

  root.dataset.articleLocked = detail.locked ? "true" : "false";
  root.dataset.articleUnlocked = detail.unlocked ? "true" : "false";

  window.dispatchEvent(
    new CustomEvent<ArticleLockStatus>(ARTICLE_LOCK_STATUS_EVENT, { detail }),
  );

  return detail;
};

export const getCurrentArticlePasswordSha = async () => {
  const index = await getArticleLockIndex(getCurrentArticleLockUri());
  return readArticleLocks()[index] ?? null;
};

export const getStoredArticlePasswordSha = async (uri: string) => {
  if (!hasBrowser()) return null;

  const index = await getArticleLockIndex(uri);
  return readArticleLocks()[index] ?? null;
};

export const hasStoredArticlePasswordSha = async (uri: string) =>
  (await getStoredArticlePasswordSha(uri)) !== null;

export const rememberCurrentArticlePasswordSha = async (
  passwordSha: string,
) => {
  const index = await getArticleLockIndex(getCurrentArticleLockUri());
  const locks = readArticleLocks();

  locks[index] = passwordSha;
  writeArticleLocks(locks);

  return index;
};

export const clearCurrentArticlePasswordSha = async () => {
  const index = await getArticleLockIndex(getCurrentArticleLockUri());
  const locks = readArticleLocks();

  delete locks[index];
  writeArticleLocks(locks);

  return index;
};
