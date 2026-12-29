import { createMemo, createSignal, onSettled } from "solid-js";

type ViewerImage = {
  src: string;
  original: string;
  alt: string;
};

export default function ImageViewer() {
  const [image, setImage] = createSignal<ViewerImage | null>(null);
  const [zoom, setZoom] = createSignal(1);
  const [rotation, setRotation] = createSignal(0);
  const isOpen = createMemo(() => image() !== null);

  const lockScroll = (locked: boolean) => {
    const el = document.documentElement;
    if (!el) return;
    el.style.overflow = locked ? "hidden" : "";
  };

  const resetTransform = () => {
    setZoom(1);
    setRotation(0);
  };

  const close = () => {
    setImage(null);
    resetTransform();
    lockScroll(false);
  };

  const openFromImage = (img: HTMLImageElement) => {
    const src = img.currentSrc || img.src;
    if (!src) return;
    setImage({
      src,
      original: img.src,
      alt: img.alt || "image",
    });
    resetTransform();
    lockScroll(true);
  };

  const handleDocumentClick = (event: MouseEvent) => {
    const target = event.target as HTMLElement | null;
    if (!(target instanceof HTMLImageElement)) return;
    if (!target.closest("article")) return;
    event.preventDefault();
    openFromImage(target);
  };

  const clampZoom = (value: number) => Math.min(Math.max(value, 0.5), 4);

  const handleKeydown = (event: KeyboardEvent) => {
    if (!isOpen()) return;
    if (event.key === "Escape") {
      close();
    }
    if (event.key === "+" || event.key === "=") {
      if (event.ctrlKey || event.metaKey) event.preventDefault();
      setZoom((z) => clampZoom(z + 0.2));
    }
    if (event.key === "-") {
      if (event.ctrlKey || event.metaKey) event.preventDefault();
      setZoom((z) => clampZoom(z - 0.2));
    }
  };

  const handleWheel = (event: WheelEvent) => {
    if (!isOpen()) return;
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const delta = event.deltaY;
    const step = Math.abs(delta) > 20 ? 0.2 : 0.1;
    setZoom((z) => clampZoom(z + (delta < 0 ? step : -step)));
  };

  onSettled(() => {
    document.addEventListener("click", handleDocumentClick, { passive: false });
    document.addEventListener("keydown", handleKeydown);
    document.addEventListener("wheel", handleWheel, { passive: false });
    document.addEventListener("astro:after-swap", close);
    return () => {
      document.removeEventListener("click", handleDocumentClick);
      document.removeEventListener("keydown", handleKeydown);
      document.removeEventListener("wheel", handleWheel);
      document.removeEventListener("astro:after-swap", close);
      lockScroll(false);
    };
  });

  return (
    <>
      {isOpen() && image() && (
        <div
          class="bg-layer/70 fixed inset-0 z-60 backdrop-blur"
          onClick={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div class="relative">
            <div class="flex h-screen w-screen items-center justify-center overflow-auto">
              <img
                src={image()!.src}
                alt={image()!.alt}
                class="max-h-[80vh] max-w-[90vw] rounded-lg select-none"
                draggable={false}
                style={{
                  transform: `scale(${zoom()}) rotate(${rotation()}deg)`,
                  transition: "transform 150ms ease",
                }}
              />
            </div>
            <div class="fixed right-0 bottom-2 left-0 flex flex-wrap items-center justify-center gap-2 pb-6">
              <div class="card flex items-center space-x-2 p-1">
                <button
                  class="btn btn-square"
                  onClick={() => setZoom((z) => clampZoom(z - 0.2))}
                  title="Zoom out"
                  aria-label="Zoom out"
                >
                  <span class="icon-[fluent--zoom-out-20-regular] h-5 w-5" />
                </button>
                <button class="btn px-4" onClick={() => setZoom(() => 1)}>
                  <span class="font-semibold tabular-nums">
                    {Math.round(zoom() * 100)}%
                  </span>
                </button>
                <button
                  class="btn btn-square"
                  onClick={() => setZoom((z) => clampZoom(z + 0.2))}
                  title="Zoom in"
                  aria-label="Zoom in"
                >
                  <span class="icon-[fluent--zoom-in-20-regular] h-5 w-5" />
                </button>
                <div class="bg-layer-content/20 h-6 w-px"></div>
                <button
                  class="btn btn-square"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  title="Rotate"
                  aria-label="Rotate"
                >
                  <span class="icon-[fluent--arrow-clockwise-20-regular] h-5 w-5" />
                </button>
                <button
                  class="btn btn-square"
                  onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
                  title="Reset view"
                  aria-label="Reset view"
                >
                  <span class="icon-[fluent--arrow-counterclockwise-20-regular] h-5 w-5" />
                </button>
                <div class="bg-layer-content/20 h-6 w-px"></div>
                <a
                  class="btn btn-square"
                  href={image()?.original}
                  title="Download image"
                >
                  <span class="icon-[fluent--arrow-download-20-regular] h-5 w-5" />
                </a>
                <button
                  class="btn btn-square"
                  onClick={close}
                  aria-label="Close viewer"
                >
                  <span class="icon-[fluent--dismiss-20-regular] h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
