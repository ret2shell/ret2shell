import { createEffect, createSignal } from "solid-js";

export function createFade() {
  const [open, setOpen] = createSignal(false);
  const [mounted, setMounted] = createSignal(false);

  createEffect(
    open,
    (visible) => {
      if (visible) {
        setMounted(true);
        return;
      }
      // Keep the inert overlay mounted for the 300ms fade in effect.css.
      const timer = setTimeout(() => setMounted(false), 300);
      return () => clearTimeout(timer);
    },
    { defer: true },
  );

  return { open, setOpen, mounted };
}
