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

interface TocItem {
  id: string;
  text: string;
  level: number;
  top: number;
}

interface TocProps {
  targetSelector?: string;
  showComments?: boolean;
  offset?: number;
  class?: string;
}

const getLabels = () => {
  const lang = document.documentElement.lang.toLowerCase();
  if (lang.startsWith("zh")) {
    return {
      title: "目录",
      open: "打开目录",
      backToTop: "返回顶部",
      comments: "跳转评论",
      print: "打印页面",
    };
  }
  return {
    title: "Contents",
    open: "Open contents",
    backToTop: "Back to Top",
    comments: "Go to Comments",
    print: "Print this page",
  };
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u4e00-\u9fa5\s-]/g, "")
    .replace(/\s+/g, "-");

function buildToc(targetSelector: string, offset: number): TocItem[] {
  const container = document.querySelector<HTMLElement>(targetSelector);
  if (!container) return [];
  const nodes = Array.from(
    container.querySelectorAll<HTMLElement>("h1, h2, h3, h4"),
  );

  return nodes
    .map((node) => {
      if (!node.id) node.id = slugify(node.textContent || "heading");
      const rect = node.getBoundingClientRect();
      const top = rect.top + window.scrollY - offset;
      return {
        id: node.id,
        text: node.textContent || "",
        level: Number(node.tagName[1]),
        top,
      };
    })
    .filter((item) => item.text.trim().length > 0);
}

function useActiveHeading(items: () => TocItem[], offset: number) {
  const [activeId, setActiveId] = createSignal<string | null>(null);

  const updateActive = () => {
    const current = window.scrollY;
    let candidate: TocItem | undefined;
    for (const item of items()) {
      if (item.top <= current + offset) candidate = item;
      else break;
    }
    setActiveId(candidate ? candidate.id : (items()[0]?.id ?? null));
  };

  createEffect(items, updateActive);

  onSettled(() => {
    window.addEventListener("scroll", updateActive, { passive: true });
    return () => window.removeEventListener("scroll", updateActive);
  });

  return activeId;
}

export default function Toc(props: TocProps): JSX.Element {
  const targetSelector = props.targetSelector ?? ".article";
  const offset = props.offset ?? 120;
  const [items, setItems] = createSignal<TocItem[]>([]);
  const [anchor, setAnchor] = createSignal({
    left: 0,
    top: 64,
    visible: false,
  });
  const [openRootId, setOpenRootId] = createSignal<string | null>(null);
  const [desktopScroll, setDesktopScroll] = createSignal({
    atTop: true,
    atBottom: true,
  });
  const [mobileScroll, setMobileScroll] = createSignal({
    atTop: true,
    atBottom: true,
  });
  const [labels, setLabels] = createSignal({
    title: "Contents",
    open: "Open contents",
    backToTop: "Back to Top",
    comments: "Go to Comments",
    print: "Print this page",
  });
  let desktopRef: HTMLDivElement | undefined;
  let mobileRef: HTMLDivElement | undefined;

  const refresh = () => setItems(buildToc(targetSelector, offset));

  const updateAnchor = () => {
    const container = document.querySelector<HTMLElement>(targetSelector);
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const margin = 16;
    const left = rect.right + margin;
    const top = Math.max(rect.top, 48);
    setAnchor({ left, top, visible: true });
  };

  onSettled(() => {
    setLabels(getLabels());
    refresh();
    const obs = new MutationObserver(() => refresh());
    const container = document.querySelector(targetSelector);
    if (container) obs.observe(container, { childList: true, subtree: true });
    updateAnchor();
    const handleViewportChange = () => {
      refresh();
      updateAnchor();
    };
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", updateAnchor, { passive: true });
    return () => {
      obs.disconnect();
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", updateAnchor);
    };
  });

  const activeId = useActiveHeading(items, offset);

  const roots = createMemo(() => {
    const list = items();
    const result: { root: TocItem; children: TocItem[] }[] = [];
    let currentRoot: TocItem | undefined;
    for (const item of list) {
      if (item.level === 2) {
        currentRoot = item;
        result.push({ root: item, children: [] });
      } else if (currentRoot && item.level === 3) {
        result[result.length - 1].children.push(item);
      }
    }
    return result;
  });

  const findRootId = (id: string | null) => {
    if (!id) return null;
    for (const group of roots()) {
      if (group.root.id === id) return group.root.id;
      if (group.children.some((child) => child.id === id)) return group.root.id;
    }
    return null;
  };

  createEffect(
    () => findRootId(activeId()),
    (rootId) => {
      if (rootId) setOpenRootId(rootId);
    },
  );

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

  createEffect(
    () => [items(), anchor()],
    () => {
      updateScrollState(desktopRef, setDesktopScroll);
      updateScrollState(mobileRef, setMobileScroll);
    },
  );

  const renderList = () => (
    <ul class="space-y-1">
      {roots().map(({ root, children }) => (
        <li>
          <a
            href={`#${root.id}`}
            class={clsx(
              "btn w-full justify-between px-4 transition-colors",
              activeId() === root.id ? "text-primary" : "text-layer-content/80",
            )}
            onClick={() => {
              const next = openRootId() === root.id ? null : root.id;
              setOpenRootId(next);
            }}
          >
            <span class="flex-1 truncate text-left">{root.text}</span>
            <Show when={children.length > 0}>
              <span
                class={clsx(
                  "icon-[fluent--chevron-down-16-regular] h-4 w-4 transition-transform",
                  openRootId() === root.id && "rotate-180",
                )}
              ></span>
            </Show>
          </a>
          <Show when={children.length > 0 && openRootId() === root.id}>
            <ul class="border-layer-content/30 mt-1 ml-4 border-l pl-3">
              {children.map((child) => (
                <li>
                  <a
                    href={`#${child.id}`}
                    class={clsx(
                      "btn w-full justify-start! px-4 transition-colors",
                      activeId() === child.id
                        ? "text-primary"
                        : "text-layer-content/70",
                    )}
                    onClick={() => {
                      setOpenRootId(root.id);
                    }}
                  >
                    <span class="truncate">{child.text}</span>
                  </a>
                </li>
              ))}
            </ul>
          </Show>
        </li>
      ))}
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
          {renderList()}
        </div>
      </div>
      <div class="card fixed right-2 bottom-2 z-30 flex items-center space-x-2 p-1">
        <a
          class="btn btn-square"
          href="#top"
          title={labels().backToTop}
          aria-label={labels().backToTop}
        >
          <span class="icon-[fluent--chevron-double-up-20-regular] h-5 w-5"></span>
        </a>
        <Show when={props.showComments}>
          <a
            class="btn btn-square"
            href="#comments"
            title={labels().comments}
            aria-label={labels().comments}
          >
            <span class="icon-[fluent--comment-20-regular] h-5 w-5"></span>
          </a>
        </Show>
        <button
          type="button"
          class="btn btn-square"
          title={labels().print}
          aria-label={labels().print}
          onClick={() => window.print()}
        >
          <span class="icon-[fluent--print-20-regular] h-5 w-5" />
        </button>
        <Popover
          class="btn-square"
          title={labels().open}
          aria-label={labels().open}
          btnContent={
            <span class="icon-[fluent--navigation-20-regular] -5 w-5"></span>
          }
          direction="tr"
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
            {renderList()}
          </div>
        </Popover>
      </div>
    </div>
  );
}
