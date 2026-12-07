import { cn } from "cn";
import { type KeyboardEvent, type PointerEvent, type RefObject, useRef } from "react";

const keyboardStep = 16;

interface Drag {
  pointerId: number;
  x: number;
  value: number;
}

interface Props {
  label: string;
  controls: string;
  edge: "left" | "right";
  target: RefObject<HTMLElement | null>;
  property: string;
  value: number;
  min: number;
  max: number;
  defaultValue: number;
  onChange: (value: number) => void;
}

export function ResizeHandle({
  label,
  controls,
  edge,
  target,
  property,
  value,
  min,
  max,
  defaultValue,
  onChange,
}: Props) {
  const direction = edge === "right" ? 1 : -1;
  const activeDrag = useRef<Drag>(null);

  const clamp = (next: number) => Math.round(Math.min(max, Math.max(min, next)));
  const widthAt = (drag: Drag, x: number) => clamp(drag.value + direction * (x - drag.x));

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || activeDrag.current) return;
    activeDrag.current = { pointerId: event.pointerId, x: event.clientX, value };
    event.currentTarget.setPointerCapture(event.pointerId);
    target.current?.setAttribute("data-resizing", "");
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const drag = activeDrag.current;
    if (drag?.pointerId !== event.pointerId) return;
    target.current?.style.setProperty(property, `${widthAt(drag, event.clientX)}px`);
  }

  function finishDrag(event: PointerEvent<HTMLDivElement>, commit: boolean) {
    const drag = activeDrag.current;
    if (drag?.pointerId !== event.pointerId) return;
    activeDrag.current = null;
    const next = commit && event.clientX !== drag.x ? widthAt(drag, event.clientX) : value;
    target.current?.removeAttribute("data-resizing");
    target.current?.style.setProperty(property, `${next}px`);
    if (next !== value) onChange(next);
  }

  function resizeWithKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    if (activeDrag.current) return;
    const next = clamp(value + step * direction * keyboardStep);
    if (next !== value) onChange(next);
  }

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-controls={controls}
      aria-orientation="vertical"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={(event) => finishDrag(event, true)}
      onPointerCancel={(event) => finishDrag(event, false)}
      onLostPointerCapture={(event) => finishDrag(event, false)}
      onDoubleClick={() => onChange(defaultValue)}
      onKeyDown={resizeWithKeyboard}
      className={cn(
        "window-no-drag absolute inset-y-2 z-10 w-2 cursor-col-resize touch-none outline-none after:absolute after:inset-y-0 after:left-1 after:w-px after:bg-muted after:mask-y-from-75% after:opacity-0 after:transition-opacity hover:after:opacity-100 hover:after:delay-150 focus-visible:after:bg-accent focus-visible:after:opacity-100 active:after:opacity-100 active:after:transition-none",
        edge === "right" ? "-right-1" : "-left-1",
      )}
    />
  );
}
