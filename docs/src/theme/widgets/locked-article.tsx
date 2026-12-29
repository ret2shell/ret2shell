import { createSignal, onSettled, Show } from "solid-js";
import {
  decryptArticleContentWithPasswordSha,
  verifyArticlePassword,
  verifyArticlePasswordSha,
} from "@helpers/crypto/article-lock-client";
import {
  clearCurrentArticlePasswordSha,
  getCurrentArticlePasswordSha,
  rememberCurrentArticlePasswordSha,
  setCurrentArticleLockStatus,
} from "@storage/article-locks";
import clsx from "clsx";
import { siteIllustration } from "@/site";

export interface LockedArticleProps {
  passwordHash: string;
  encrypted: string;
  message?: string;
}

export default function LockedArticle(props: LockedArticleProps) {
  const [error, setError] = createSignal<string | null>(null);
  const [busy, setBusy] = createSignal(false);
  const [content, setContent] = createSignal<string | null>(null);

  const unlockWithPasswordSha = async (
    passwordSha: string,
    persist: boolean,
  ) => {
    const matched = await verifyArticlePasswordSha(
      passwordSha,
      props.passwordHash,
    );
    if (!matched) {
      throw new Error("Invalid article password");
    }

    const html = await decryptArticleContentWithPasswordSha(
      props.encrypted,
      passwordSha,
    );

    if (persist) {
      await rememberCurrentArticlePasswordSha(passwordSha);
    }

    setContent(html);
    setCurrentArticleLockStatus(true);
  };

  const tryStoredUnlock = async () => {
    try {
      const storedPasswordSha = await getCurrentArticlePasswordSha();
      if (!storedPasswordSha) {
        setCurrentArticleLockStatus(false);
        return;
      }

      setBusy(true);
      await unlockWithPasswordSha(storedPasswordSha, false);
    } catch {
      await clearCurrentArticlePasswordSha();
      setCurrentArticleLockStatus(false);
    } finally {
      setBusy(false);
    }
  };

  onSettled(() => {
    setCurrentArticleLockStatus(false);
    void tryStoredUnlock();
  });

  const onSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    if (busy()) return;
    setError(null);

    const form = event.currentTarget as HTMLFormElement;
    const formData = new FormData(form);
    const password = (formData.get("password") as string | null)?.trim() ?? "";

    if (!password) {
      setError("x_x");
      return;
    }

    setBusy(true);
    try {
      const { matched, passwordSha } = await verifyArticlePassword(
        password,
        props.passwordHash,
      );
      if (!matched) {
        setError("x_x");
        setCurrentArticleLockStatus(false);
        return;
      }

      await unlockWithPasswordSha(passwordSha, true);
    } catch {
      setError("x_x");
      setCurrentArticleLockStatus(false);
    } finally {
      setBusy(false);
      form.reset();
    }
  };

  return (
    <div class="flex w-full flex-col items-center justify-center">
      <Show
        when={!content()}
        fallback={
          <div class="w-full space-y-4" innerHTML={content() ?? ""}></div>
        }
      >
        <img
          src={siteIllustration}
          title="Locked"
          alt="Locked article"
          class="max-h-24 object-contain"
        />
        <form class="flex items-center space-x-2" onSubmit={onSubmit}>
          <div
            class={clsx(
              "card flex h-12 items-center px-4",
              error() && "border-error!",
            )}
          >
            <input
              type="password"
              name="password"
              class="h-10 min-w-64 flex-1"
              placeholder={props.message ?? "******"}
              autocomplete="current-password"
              required
            />
          </div>
          <div class="card p-1">
            <button type="submit" class="btn btn-square" disabled={busy()}>
              {busy() ? (
                <span class="icon" />
              ) : (
                <span class="icon-[fluent--lock-closed-key-20-regular] h-5 w-5" />
              )}
            </button>
          </div>
        </form>
      </Show>
    </div>
  );
}
