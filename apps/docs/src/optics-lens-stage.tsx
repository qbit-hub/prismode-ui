import {
  useEffect,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";

const edgeInset = 6;
const arrowStep = 12;
const arrowDirections = new Map([
  ["ArrowLeft", [-1, 0]],
  ["ArrowRight", [1, 0]],
  ["ArrowUp", [0, -1]],
  ["ArrowDown", [0, 1]],
]);

type Offset = { x: number; y: number };

function moveLens(stage: HTMLDivElement, lens: HTMLDivElement, offset: Offset) {
  const bounds = stage.getBoundingClientRect();
  const size = lens.getBoundingClientRect();
  const clamp = (offset: number, space: number) => {
    const limit = Math.max(0, space / 2 - edgeInset);
    return Math.max(-limit, Math.min(limit, offset));
  };
  const x = clamp(offset.x, bounds.width - size.width);
  const y = clamp(offset.y, bounds.height - size.height);
  stage.style.setProperty("--optics-x", `${x}px`);
  stage.style.setProperty("--optics-y", `${y}px`);
  return { x, y };
}

export interface LensBindings {
  ref: RefObject<HTMLDivElement | null>;
  className: string;
  role: "group";
  tabIndex: number;
  "aria-label": string;
  "aria-describedby": string;
  onPointerDown: (event: PointerEvent<HTMLDivElement>) => void;
  onPointerMove: (event: PointerEvent<HTMLDivElement>) => void;
  onPointerUp: (event: PointerEvent<HTMLDivElement>) => void;
  onPointerCancel: (event: PointerEvent<HTMLDivElement>) => void;
  onLostPointerCapture: (event: PointerEvent<HTMLDivElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
}

export function LensStage({
  name,
  caption,
  instructions,
  reset,
  children,
}: {
  name: string;
  caption: string;
  instructions: string;
  reset: number;
  children: (bindings: LensBindings) => ReactNode;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const position = useRef<Offset>({ x: 0, y: 0 });
  const drag = useRef<(Offset & { pointerId: number }) | null>(null);

  useEffect(() => {
    const bounds = stage.current!;
    const target = lens.current!;
    const observer = new ResizeObserver(() => {
      position.current = moveLens(bounds, target, position.current);
    });
    position.current = moveLens(bounds, target, { x: 0, y: 0 });
    observer.observe(bounds);
    observer.observe(target);
    return () => {
      observer.disconnect();
      const pointer = drag.current;
      drag.current = null;
      delete target.dataset.dragging;
      if (pointer && target.hasPointerCapture(pointer.pointerId))
        target.releasePointerCapture(pointer.pointerId);
    };
  }, [reset]);

  function start(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || drag.current) return;
    const target = event.currentTarget;
    const rect = target.getBoundingClientRect();
    target.setPointerCapture(event.pointerId);
    drag.current = {
      pointerId: event.pointerId,
      x: event.clientX - (rect.left + rect.width / 2),
      y: event.clientY - (rect.top + rect.height / 2),
    };
    target.dataset.dragging = "true";
    target.focus({ preventScroll: true });
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const pointer = drag.current;
    if (pointer?.pointerId !== event.pointerId) return;
    const bounds = stage.current!;
    const rect = bounds.getBoundingClientRect();
    position.current = moveLens(bounds, event.currentTarget, {
      x: event.clientX - pointer.x - (rect.left + rect.width / 2),
      y: event.clientY - pointer.y - (rect.top + rect.height / 2),
    });
  }

  function stop(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;
    drag.current = null;
    delete event.currentTarget.dataset.dragging;
    // The browser releases capture after pointerup or pointercancel.
  }

  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    const direction = arrowDirections.get(event.key);
    if (!direction) return;
    event.preventDefault();
    const [x, y] = direction;
    position.current = moveLens(stage.current!, event.currentTarget, {
      x: position.current.x + x * arrowStep,
      y: position.current.y + y * arrowStep,
    });
  }

  return (
    <figure>
      <figcaption>{caption}</figcaption>
      <div ref={stage} className="optics-pattern" data-testid={`${name}-stage`}>
        {children({
          ref: lens,
          className: "optics-lens",
          role: "group",
          tabIndex: 0,
          "aria-label": caption,
          "aria-describedby": instructions,
          onPointerDown: start,
          onPointerMove: move,
          onPointerUp: stop,
          onPointerCancel: stop,
          onLostPointerCapture: stop,
          onKeyDown: keyDown,
        })}
      </div>
    </figure>
  );
}
