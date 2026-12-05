import {
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type RefObject,
  useEffectEvent,
  useLayoutEffect,
  useRef,
} from "react";

const closeDelayMs = 300;

interface Options {
  floating: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sidebarId: string;
  rootRef: RefObject<HTMLElement | null>;
  sidebarRef: RefObject<HTMLElement | null>;
}

export function usePeek({ floating, open, onOpenChange, sidebarId, rootRef, sidebarRef }: Options) {
  const isPeeking = floating && open;
  const isHidden = floating && !open;
  const openedByPointer = useRef(false);
  const returnFocus = useRef<Element | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function belongsToPeek(target: EventTarget | null) {
    if (!(target instanceof Element) || target === document.body) return false;
    return (
      Boolean(sidebarRef.current?.contains(target)) ||
      !rootRef.current?.contains(target) ||
      target.closest(`[aria-controls="${CSS.escape(sidebarId)}"]`) !== null
    );
  }

  function cancelClose() {
    clearTimeout(closeTimer.current);
  }

  function scheduleClose() {
    cancelClose();
    if (!isPeeking || belongsToPeek(document.activeElement)) return;
    closeTimer.current = setTimeout(() => onOpenChange(false), closeDelayMs);
  }

  const dismissOutside = useEffectEvent((event: PointerEvent) => {
    if (!belongsToPeek(event.target)) onOpenChange(false);
  });

  useLayoutEffect(() => {
    if (!isPeeking) return;
    returnFocus.current = document.activeElement;
    if (!openedByPointer.current) sidebarRef.current?.focus({ preventScroll: true });
    const listener = (event: PointerEvent) => dismissOutside(event);
    document.addEventListener("pointerdown", listener, true);
    return () => {
      document.removeEventListener("pointerdown", listener, true);
      clearTimeout(closeTimer.current);
      openedByPointer.current = false;
    };
  }, [isPeeking, sidebarRef]);

  useLayoutEffect(() => {
    if (!isHidden) return;
    const target = returnFocus.current;
    returnFocus.current = null;
    if (
      sidebarRef.current?.contains(document.activeElement) &&
      target instanceof HTMLElement &&
      target.isConnected
    ) {
      target.focus({ preventScroll: true });
    }
  }, [isHidden, sidebarRef]);

  return {
    edgeProps: {
      onPointerEnter() {
        openedByPointer.current = true;
        cancelClose();
        onOpenChange(true);
      },
      onPointerLeave: scheduleClose,
    },
    sidebarProps: {
      onPointerEnter: cancelClose,
      onPointerLeave: scheduleClose,
      onKeyDown(event: KeyboardEvent<HTMLElement>) {
        if (!isPeeking || event.key !== "Escape") return;
        if (!(event.target instanceof Node) || !sidebarRef.current?.contains(event.target)) return;
        event.stopPropagation();
        onOpenChange(false);
      },
      onClick(event: MouseEvent<HTMLElement>) {
        if (isPeeking && event.target instanceof Element && event.target.closest("a[href]")) {
          onOpenChange(false);
        }
      },
      onBlur(event: FocusEvent<HTMLElement>) {
        if (isPeeking && event.relatedTarget && !belongsToPeek(event.relatedTarget)) {
          onOpenChange(false);
        }
      },
    },
  };
}
