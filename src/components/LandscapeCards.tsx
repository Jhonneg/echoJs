import { useEffect, useRef } from "react";
import { sceneNames, sceneOrder, type SceneId } from "../scenes/scene";
import { landscapePictures } from "./landscapeCards";

type Props = {
  // The landscape shown, or the one asked for while it loads; marked "Now showing".
  current: SceneId;
  onPick(id: SceneId): void;
  // Owned by AudioControls so opening Options can close the cards.
  open: boolean;
  onOpenChange(open: boolean): void;
};

// UI11/UI12: the landscape picker. A button named for the current landscape opens picture
// cards; it opens and closes like Options (outside press or Escape). The cards stay in the
// page, tagged by landscape, and their pictures load only once the panel is first opened.
export function LandscapeCards({ current, onPick, open, onOpenChange }: Props) {
  const details = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  useEffect(() => {
    const close = (returnFocus: boolean) => {
      if (!details.current?.open) return;
      onOpenChange(false);
      if (returnFocus) trigger.current?.focus({ preventScroll: true });
    };
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !details.current?.contains(event.target)) close(false);
    };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") close(true); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [onOpenChange]);
  const pick = (id: SceneId) => {
    onPick(id);
    onOpenChange(false);
    trigger.current?.focus({ preventScroll: true });
  };
  return (
    <details
      ref={details}
      className="landscape-browser"
      open={open}
      onToggle={(event) => {
        if (event.currentTarget.open !== open) onOpenChange(event.currentTarget.open);
      }}
    >
      <summary
        ref={trigger}
        className="landscape-picker"
        aria-label={`Landscape: ${sceneNames[current]}, browse landscapes`}
        title="Browse landscapes (← / → or 1–7)"
      >
        <svg className="picker-grid" aria-hidden="true" viewBox="0 0 16 16">
          <rect x="2" y="2" width="5" height="5" rx="1" /><rect x="9" y="2" width="5" height="5" rx="1" />
          <rect x="2" y="9" width="5" height="5" rx="1" /><rect x="9" y="9" width="5" height="5" rx="1" />
        </svg>
        <span className="picker-name">{sceneNames[current]}</span>
        <svg className="picker-chevron" aria-hidden="true" viewBox="0 0 16 16"><path d="m4 6 4 4 4-4" /></svg>
      </summary>
      <section className="landscape-cards" aria-labelledby="landscape-cards-heading">
        <div className="chooser-header">
          <h2 id="landscape-cards-heading">Landscapes</h2>
          <button
            type="button"
            className="chooser-close"
            aria-label="Close landscapes"
            onClick={() => {
              onOpenChange(false);
              trigger.current?.focus();
            }}
          >
            ×
          </button>
        </div>
        <ul className="landscape-card-grid">
          {sceneOrder.map((id, index) => (
            <li key={id}>
              <button
                type="button"
                className="landscape-card"
                data-scene={id}
                aria-current={id === current ? "true" : undefined}
                aria-keyshortcuts={String(index + 1)}
                onClick={() => pick(id)}
              >
                <img src={landscapePictures[id]} alt="" width={640} height={360} loading="lazy" decoding="async" />
                <span className="landscape-card-name">{sceneNames[id]}</span>
                <span className="landscape-card-meta" aria-hidden="true">
                  {id === current ? "Now showing" : id === "delirium" ? "Preview" : ""}
                  <kbd>{index + 1}</kbd>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </details>
  );
}
