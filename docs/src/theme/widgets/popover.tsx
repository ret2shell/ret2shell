import { createEffect, createSignal, omit, Show } from "solid-js";
import { Portal, type ComponentProps, type JSX } from "@solidjs/web";
import { createFade } from "./create-fade";

export default function Popover(
  props: ComponentProps<"button"> & {
    direction?: "top" | "bottom" | "left" | "right" | "tr" | "tl" | "br" | "bl";
    btnContent: JSX.Element;
    children?: JSX.Element;
  },
) {
  const native = omit(
    props,
    "btnContent",
    "children",
    "direction",
    "class",
    "ref",
  );
  const { open, setOpen, mounted } = createFade();
  const [position, setPosition] = createSignal({
    top: 0,
    left: 0,
    width: 0,
    height: 0,
  });
  let anchorRef: HTMLButtonElement | undefined;
  let panel: HTMLDivElement | undefined;

  const updatePosition = () => {
    if (!anchorRef || typeof window === "undefined") return;
    const rect = anchorRef.getBoundingClientRect();
    setPosition({
      top: rect.top + window.scrollY,
      left: rect.left + window.scrollX,
      width: rect.width,
      height: rect.height,
    });
  };

  const directionStyle = () => {
    const pos = position();
    const offset = 8;
    const horizontalMargin = 4;
    switch (props.direction || "top") {
      case "bottom":
        return {
          top: `${pos.top + pos.height + offset}px`,
          left: `${pos.left + pos.width / 2}px`,
          transform: "translate(-50%, 0)",
        };
      case "left":
        return {
          top: `${pos.top + pos.height / 2}px`,
          left: `${pos.left - offset}px`,
          transform: "translate(-100%, -50%)",
        };
      case "right":
        return {
          top: `${pos.top + pos.height / 2}px`,
          left: `${pos.left + pos.width + offset}px`,
          transform: "translate(0, -50%)",
        };
      case "tr":
        return {
          top: `${pos.top - offset}px`,
          left: `${pos.left + pos.width + horizontalMargin}px`,
          transform: "translate(-100%, -100%)",
        };
      case "tl":
        return {
          top: `${pos.top - offset}px`,
          left: `${pos.left - horizontalMargin}px`,
          transform: "translate(0, -100%)",
        };
      case "br":
        return {
          top: `${pos.top + pos.height + offset}px`,
          left: `${pos.left + pos.width + horizontalMargin}px`,
          transform: "translate(-100%, 0)",
        };
      case "bl":
        return {
          top: `${pos.top + pos.height + offset}px`,
          left: `${pos.left - horizontalMargin}px`,
          transform: "translate(0, 0)",
        };
      default:
        return {
          top: `${pos.top - offset}px`,
          left: `${pos.left + pos.width / 2}px`,
          transform: "translate(-50%, -100%)",
        };
    }
  };

  createEffect(open, (visible) => {
    if (!visible) return;
    const dismiss = (event: PointerEvent) => {
      const target = event.target;
      // Mobile search opens a dialog in a second portal owned by this menu.
      if (target instanceof Element && target.closest('[role="dialog"]'))
        return;
      if (
        target instanceof Node &&
        !anchorRef?.contains(target) &&
        !panel?.contains(target)
      ) {
        setOpen(false);
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        anchorRef?.focus();
      }
    };
    const controller = new AbortController();
    const { signal } = controller;
    window.addEventListener("resize", updatePosition, { signal });
    window.addEventListener("scroll", updatePosition, {
      signal,
      capture: true,
    });
    document.addEventListener("pointerdown", dismiss, { signal });
    document.addEventListener("keydown", escape, { signal });
    return () => controller.abort();
  });

  return (
    <>
      <button
        {...native}
        aria-expanded={open() ? "true" : "false"}
        ref={[(el) => (anchorRef = el), props.ref]}
        class={["btn relative", props.class]}
        onClick={() => {
          if (!open()) updatePosition();
          setOpen((value) => !value);
        }}
      >
        {props.btnContent}
      </button>
      <Portal>
        <Show when={mounted()}>
          <div
            ref={(el) => (panel = el)}
            inert={!open()}
            class="fade-group-up absolute z-10 min-w-max inert:translate-y-6 inert:opacity-0 starting:translate-y-6 starting:opacity-0"
            style={directionStyle()}
          >
            {props.children}
          </div>
        </Show>
      </Portal>
    </>
  );
}
