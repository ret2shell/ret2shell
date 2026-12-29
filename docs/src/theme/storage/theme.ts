import { pickPreferredLocale, type Locale } from "@helpers/i18n";
import { createPrefersDark } from "@solid-primitives/media";
import { makePersisted } from "@solid-primitives/storage";
import { createEffect, createRoot, createStore, onSettled } from "solid-js";

type ThemeState = {
  theme: string;
  locale: Locale;
  colorScheme: "light" | "dark";
  colorSchemeFollowsSystem: boolean;
};

// The store is shared across Astro islands; DOM listeners belong to the
// mounted switcher and must be released on client-side navigation.
const [themeStore, setThemeStore] = createRoot(() =>
  makePersisted(
    createStore<ThemeState>({
      theme: "rx",
      locale: pickPreferredLocale([...navigator.languages, navigator.language]),
      colorScheme: "dark",
      colorSchemeFollowsSystem: true,
    }),
    { name: "theme" },
  ),
);
export { themeStore };

export function toggleColorScheme() {
  setThemeStore((state) => {
    state.colorScheme = state.colorScheme === "dark" ? "light" : "dark";
    state.colorSchemeFollowsSystem = false;
  });
}

export function setLocale(locale: Locale) {
  setThemeStore((state) => {
    state.locale = locale;
  });
}

function applyTheme(scheme: ThemeState["colorScheme"]) {
  document.documentElement.dataset.theme = `${themeStore.theme}-${scheme}`;
  document.documentElement.dataset.style = scheme;
}

export function initThemeSwitcher() {
  const prefersDark = createPrefersDark();
  createEffect(() => themeStore.colorScheme, applyTheme);
  createEffect(
    () => (themeStore.colorSchemeFollowsSystem ? prefersDark() : null),
    (dark) => {
      if (dark === null) return;
      setThemeStore((state) => {
        state.colorScheme = dark ? "dark" : "light";
      });
    },
  );

  onSettled(() => {
    const beforePrint = () => applyTheme("light");
    const afterPrint = () => applyTheme(themeStore.colorScheme);
    window.addEventListener("beforeprint", beforePrint);
    window.addEventListener("afterprint", afterPrint);
    return () => {
      window.removeEventListener("beforeprint", beforePrint);
      window.removeEventListener("afterprint", afterPrint);
    };
  });
}
