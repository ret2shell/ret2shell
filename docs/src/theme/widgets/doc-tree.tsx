import clsx from "clsx";
import {
  createEffect,
  createMemo,
  createSignal,
  onSettled,
  Show,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import Popover from "@widgets/popover";
import { useLocation } from "@helpers/location";
import type { DocTreeItem } from "@helpers/doc-tree";

interface DocTreeProps {
  items: DocTreeItem[];
  targetSelector?: string;
  class?: string;
}

const normalizePath = (value: string) => value.replace(/\/+$/, "") || "/";

const findPathToHref = (
  nodes: DocTreeItem[],
  target: string,
): DocTreeItem[] | null => {
  for (const node of nodes) {
    if (node.href && normalizePath(node.href) === target) {
      return [node];
    }
    if (node.children?.length) {
      const path = findPathToHref(node.children, target);
      if (path) return [node, ...path];
    }
  }
  return null;
};

export default function DocTree(props: DocTreeProps): JSX.Element {
  const targetSelector = props.targetSelector ?? ".article";
  const { location } = useLocation();
  const [anchor, setAnchor] = createSignal({
    left: 0,
    top: 64,
    visible: false,
  });
  const [desktopScroll, setDesktopScroll] = createSignal({
    atTop: true,
    atBottom: true,
  });
  const [mobileScroll, setMobileScroll] = createSignal({
    atTop: true,
    atBottom: true,
  });
  const [openNodeIds, setOpenNodeIds] = createSignal<Set<string>>(new Set());
  let desktopRef: HTMLDivElement | undefined;
  let mobileRef: HTMLDivElement | undefined;

  const currentPath = createMemo(() =>
    normalizePath(location().pathname || "/"),
  );

  const activePath = createMemo(
    () => findPathToHref(props.items, currentPath()) ?? [],
  );

  const updateAnchor = () => {
    const container = document.querySelector<HTMLElement>(targetSelector);
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const margin = 16;
    const panelWidth = 256;
    const left = rect.left - panelWidth - margin;
    const top = Math.max(rect.top, 48);
    setAnchor({ left, top, visible: left > 8 });
  };

  onSettled(() => {
    updateAnchor();
    const handleViewportChange = () => updateAnchor();
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", updateAnchor, { passive: true });
    return () => {
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", updateAnchor);
    };
  });

  const updateScrollState = (
    el: HTMLElement | undefined,
    setter: (value: { atTop: boolean; atBottom: boolean }) => void,
  ) => {
    if (!el) return;
    const atTop = el.scrollTop <= 0;
    const atBottom =
      Math.ceil(el.scrollTop + el.clientHeight) >= el.scrollHeight;
    setter({ atTop, atBottom });
  };

  createEffect(anchor, () => {
    updateScrollState(desktopRef, setDesktopScroll);
    updateScrollState(mobileRef, setMobileScroll);
  });

  createEffect(activePath, (path) => {
    if (!path.length) return;
    // ensure the current branch stays open, including the active node's children
    setOpenNodeIds((prev) => {
      const next = new Set(prev);
      path.forEach((node) => {
        if (node.children?.length) next.add(node.id);
      });
      // keep ancestors open even if they currently have no children
      for (let i = 0; i < path.length - 1; i += 1) {
        next.add(path[i].id);
      }
      return next;
    });
  });

  const toggleNode = (id: string) => {
    const next = new Set(openNodeIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setOpenNodeIds(next);
  };

  const isOpen = (id: string) => openNodeIds().has(id);

  const renderNodes = (nodes: DocTreeItem[], depth = 0) => (
    <ul class="space-y-1">
      {nodes.map((node) => {
        const href = node.href;
        const isActive = href ? normalizePath(href) === currentPath() : false;
        const hasChildren = Boolean(node.children && node.children.length > 0);
        const open = hasChildren ? isOpen(node.id) : false;
        const label = (
          <span class="flex-1 truncate text-start" title={node.title}>
            {node.title}
          </span>
        );
        const chevron = hasChildren ? (
          <span
            class={clsx(
              "icon-[fluent--chevron-down-16-regular] h-4 w-4",
              "text-layer-content/60",
              open && "rotate-180",
            )}
          ></span>
        ) : null;
        return (
          <li>
            {href ? (
              <a
                href={href}
                class={clsx(
                  "btn w-full justify-between px-4 transition-colors",
                  isActive ? "text-primary" : "text-layer-content/80",
                )}
                onClick={() => {
                  if (hasChildren) toggleNode(node.id);
                }}
              >
                {label}
                {chevron}
              </a>
            ) : (
              <button
                type="button"
                class={clsx(
                  "btn w-full justify-between px-4 text-left transition-colors",
                  "text-layer-content/70",
                )}
                onClick={() => {
                  if (hasChildren) toggleNode(node.id);
                }}
                aria-expanded={open ? "true" : "false"}
                aria-label="Toggle"
              >
                {label}
                {chevron}
              </button>
            )}
            <Show when={hasChildren && open}>
              <div
                class={clsx(
                  "border-layer-content/30 ml-4 border-l pl-3",
                  depth === 0 && "mt-1",
                )}
              >
                {renderNodes(node.children || [], depth + 1)}
              </div>
            </Show>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div class={props.class}>
      <div class="hidden xl:block">
        <div
          ref={desktopRef}
          class={clsx(
            "fixed max-h-[70vh] w-64 overflow-auto p-4 transition-colors",
            !desktopScroll().atTop && "border-layer-content/60 border-t",
            !desktopScroll().atBottom && "border-layer-content/60 border-b",
          )}
          style={{
            left: `${anchor().left}px`,
            top: `${anchor().top}px`,
            opacity: anchor().visible ? 1 : 0,
          }}
          onScroll={() => updateScrollState(desktopRef, setDesktopScroll)}
        >
          {renderNodes(props.items)}
        </div>
      </div>
      <div class="card fixed bottom-2 left-2 z-30 flex items-center space-x-2 p-1">
        <Popover
          class="btn-square"
          btnContent={
            <span class="icon-[fluent--book-number-20-regular] h-5 w-5" />
          }
          direction="tl"
        >
          <div
            ref={mobileRef}
            class={clsx(
              "card max-h-72 w-64 overflow-auto rounded-xl p-1 transition-colors",
              !mobileScroll().atTop && "border-primary/60 border-t-2",
              !mobileScroll().atBottom && "border-primary/60 border-b-2",
            )}
            onScroll={() => updateScrollState(mobileRef, setMobileScroll)}
          >
            {renderNodes(props.items)}
          </div>
        </Popover>
      </div>
    </div>
  );
}
