import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { useShell } from "#ui/shell/context.ts";
import {
  clampSidebarWidth,
  defaultSidebarWidth,
  maxSidebarWidth,
  minSidebarWidth,
  sidebarWidthProperty,
} from "#ui/shell/sidebar-width.ts";

const keyboardStep = 16;

export function ResizeHandle() {
  const { width, onWidthChange, rootRef } = useShell();
  const grabOffset = useRef(0);
  const draggedWidth = useRef<number>(null);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    grabOffset.current = event.clientX - width;
    event.currentTarget.setPointerCapture(event.pointerId);
    rootRef.current?.setAttribute("data-resizing", "");
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const nextWidth = clampSidebarWidth(event.clientX - grabOffset.current);
    draggedWidth.current = nextWidth;
    rootRef.current?.style.setProperty(sidebarWidthProperty, `${nextWidth}px`);
  }

  function endDrag() {
    rootRef.current?.removeAttribute("data-resizing");
    if (draggedWidth.current !== null) onWidthChange(draggedWidth.current);
    draggedWidth.current = null;
  }

  function resizeWithKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    onWidthChange(clampSidebarWidth(width + direction * keyboardStep));
  }

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label="Resize sidebar"
      aria-orientation="vertical"
      aria-valuemin={minSidebarWidth}
      aria-valuemax={maxSidebarWidth}
      aria-valuenow={width}
      onPointerDown={startDrag}
      onPointerMove={drag}
      onLostPointerCapture={endDrag}
      onDoubleClick={() => onWidthChange(defaultSidebarWidth)}
      onKeyDown={resizeWithKeyboard}
      className="window-no-drag absolute inset-y-2 -right-1 z-10 w-2 cursor-col-resize touch-none outline-none after:absolute after:inset-y-0 after:left-1 after:w-px after:bg-muted after:mask-y-from-75% after:opacity-0 after:transition-opacity hover:after:opacity-100 hover:after:delay-150 focus-visible:after:bg-accent focus-visible:after:opacity-100 focus-visible:after:delay-0 active:after:opacity-100 active:after:transition-none"
    />
  );
}
