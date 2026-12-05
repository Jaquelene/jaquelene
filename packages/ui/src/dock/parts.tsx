import { cn } from "cn";
import {
  type ComponentProps,
  createContext,
  type CSSProperties,
  type HTMLAttributes,
  type PointerEvent,
  use,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { durationFor, emphasizedEasing } from "#ui/motion.ts";

export interface DockPosition {
  x: number;
  y: number;
}

type Point = DockPosition;

interface Bounds {
  min: Point;
  max: Point;
}

interface ActiveDrag {
  element: HTMLElement;
  bounds: Bounds;
  lift: Point;
  offset: Point;
  sample: { point: Point; time: number };
  velocity: Point;
  release: () => void;
}

interface Drag {
  pointerId: number;
  origin: Point;
  active?: ActiveDrag;
}

const inset = 16;
const dragThreshold = 4;
const throwMs = 150;
const releaseWindowMs = 80;
const minSampleMs = 8;
const reducedMotion = "(prefers-reduced-motion: reduce)";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function unit(value: number) {
  return clamp(value, 0, 1);
}

function placement(position: DockPosition | null): CSSProperties {
  if (position === null) {
    return { position: "absolute", insetInline: 0, bottom: inset, marginInline: "auto" };
  }
  return {
    position: "fixed",
    left: `calc(${inset}px + (100% - ${2 * inset}px) * ${unit(position.x)})`,
    top: `calc(${inset}px + (100% - ${2 * inset}px) * ${unit(position.y)})`,
    translate: `${-100 * unit(position.x)}% ${-100 * unit(position.y)}%`,
  };
}

function translate({ x, y }: Point) {
  return `translate(${x}px, ${y}px)`;
}

function within({ x, y }: Point, { min, max }: Bounds): Point {
  return { x: clamp(x, min.x, max.x), y: clamp(y, min.y, max.y) };
}

function fraction(value: number, min: number, max: number) {
  return max > min ? unit((value - min) / (max - min)) : 0.5;
}

function positionAt({ x, y }: Point, { min, max }: Bounds): DockPosition {
  return { x: fraction(x, min.x, max.x), y: fraction(y, min.y, max.y) };
}

function boundsOf(rest: DOMRect): Bounds {
  return {
    min: { x: inset - rest.left, y: inset - rest.top },
    max: { x: window.innerWidth - inset - rest.right, y: window.innerHeight - inset - rest.bottom },
  };
}

function halt(element: HTMLElement) {
  const shown = element.getBoundingClientRect();
  for (const animation of element.getAnimations()) animation.cancel();
  return shown;
}

function restingOffset({ bounds, offset, sample, velocity }: ActiveDrag) {
  const reach = performance.now() - sample.time < releaseWindowMs ? throwMs : 0;
  return within({ x: offset.x + velocity.x * reach, y: offset.y + velocity.y * reach }, bounds);
}

function pointOf({ clientX, clientY }: { clientX: number; clientY: number }): Point {
  return { x: clientX, y: clientY };
}

function useDock(
  position: DockPosition | null,
  onPositionChange: (position: DockPosition | null) => void,
) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag>(null);
  const [pinned, setPinned] = useState<DockPosition | null>(null);

  function pin(bounds: Bounds) {
    flushSync(() => setPinned(positionAt({ x: 0, y: 0 }, bounds)));
  }

  function settle(element: HTMLElement, next: DockPosition | null) {
    const from = halt(element);
    element.style.transform = "";
    flushSync(() => {
      setPinned(null);
      if (next !== position) onPositionChange(next);
    });
    const to = element.getBoundingClientRect();
    const gap = { x: from.left - to.left, y: from.top - to.top };
    if (matchMedia(reducedMotion).matches || Math.hypot(gap.x, gap.y) < 1) return;
    if (next === null) pin(boundsOf(to));
    const animation = element.animate([{ transform: translate(gap) }, { transform: "none" }], {
      duration: durationFor(Math.hypot(gap.x, gap.y)),
      easing: emphasizedEasing,
    });
    animation.onfinish = () => setPinned(null);
  }

  function begin(element: HTMLElement, origin: Point): ActiveDrag {
    const lifted = halt(element);
    const rest = element.getBoundingClientRect();
    const bounds = boundsOf(rest);
    if (position === null) pin(bounds);
    const lift = { x: lifted.left - rest.left, y: lifted.top - rest.top };
    const { cursor, userSelect } = document.body.style;
    document.body.style.cursor = "grabbing";
    document.body.style.userSelect = "none";
    function cancelOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      latestFinish.current(false);
    }
    window.addEventListener("keydown", cancelOnEscape, { capture: true });
    return {
      element,
      bounds,
      lift,
      offset: lift,
      sample: { point: origin, time: -Infinity },
      velocity: { x: 0, y: 0 },
      release() {
        Object.assign(document.body.style, { cursor, userSelect });
        window.removeEventListener("keydown", cancelOnEscape, { capture: true });
      },
    };
  }

  function move(origin: Point, active: ActiveDrag, point: Point) {
    const { element, bounds, lift, sample } = active;
    active.offset = within(
      { x: lift.x + point.x - origin.x, y: lift.y + point.y - origin.y },
      bounds,
    );
    element.style.transform = translate(active.offset);
    const time = performance.now();
    const elapsed = time - sample.time;
    if (elapsed < minSampleMs) return;
    active.velocity = {
      x: (point.x - sample.point.x) / elapsed,
      y: (point.y - sample.point.y) / elapsed,
    };
    active.sample = { point, time };
  }

  function finish(shouldCommit: boolean) {
    const active = drag.current?.active;
    drag.current = null;
    if (!active) return;
    active.release();
    settle(
      active.element,
      shouldCommit ? positionAt(restingOffset(active), active.bounds) : position,
    );
  }

  const latestFinish = useRef(finish);
  useLayoutEffect(() => {
    latestFinish.current = finish;
  });
  useEffect(() => () => drag.current?.active?.release(), []);

  const handle: HTMLAttributes<HTMLElement> = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.button !== 0 || drag.current) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { pointerId: event.pointerId, origin: pointOf(event) };
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const current = drag.current;
      if (!current || current.pointerId !== event.pointerId || !ref.current) return;
      const point = pointOf(event);
      if (!current.active) {
        const distance = Math.hypot(point.x - current.origin.x, point.y - current.origin.y);
        if (distance < dragThreshold) return;
        current.active = begin(ref.current, current.origin);
      }
      move(current.origin, current.active, point);
    },
    onPointerUp: () => finish(true),
    onPointerCancel: () => finish(false),
    onDoubleClick() {
      if (ref.current) settle(ref.current, null);
    },
  };

  return { ref, handle, placement: placement(pinned ?? position) };
}

const HandleContext = createContext<HTMLAttributes<HTMLElement>>({});

interface RootProps extends Omit<ComponentProps<"div">, "ref"> {
  position: DockPosition | null;
  onPositionChange: (position: DockPosition | null) => void;
}

export function Root({
  position,
  onPositionChange,
  className,
  style,
  children,
  ...props
}: RootProps) {
  const { ref, handle, placement } = useDock(position, onPositionChange);
  return (
    <div
      {...props}
      ref={ref}
      className={cn("z-10 w-max", className)}
      style={{ ...placement, ...style }}
    >
      <HandleContext value={handle}>{children}</HandleContext>
    </div>
  );
}

export function Handle({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden
      {...use(HandleContext)}
      {...props}
      className={cn(
        "flex touch-none cursor-grab items-center justify-center active:cursor-grabbing",
        className,
      )}
    />
  );
}
