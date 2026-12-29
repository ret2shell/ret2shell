import { omit, onSettled, Show } from "solid-js";
import { Portal, type ComponentProps, type JSX } from "@solidjs/web";
import { createFade } from "./create-fade";

export default function Modal(
  props: ComponentProps<"button"> & {
    btnContent: JSX.Element;
    children: JSX.Element;
    type?: HTMLButtonElement["type"];
  },
) {
  const native = omit(props, "btnContent", "children", "type", "class");
  const { open, setOpen, mounted } = createFade();

  const close = () => setOpen(false);

  onSettled(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  });

  return (
    <>
      <button
        {...native}
        class={["btn", props.class]}
        type={props.type ?? "button"}
        onClick={() => setOpen(true)}
      >
        {props.btnContent}
      </button>

      <Portal>
        <Show when={mounted()}>
          <div
            inert={!open()}
            class="fade-group fixed inset-0 z-50 flex justify-center inert:opacity-0 starting:opacity-0"
          >
            <div
              class="bg-layer/60 fixed inset-0 backdrop-blur-md"
              aria-hidden="true"
              onClick={close}
            />
            <div
              role="dialog"
              aria-modal="true"
              class="relative z-10 flex w-full max-w-5xl flex-col overflow-auto px-3 py-16 lg:px-6"
            >
              {props.children}
            </div>
          </div>
        </Show>
      </Portal>
    </>
  );
}
