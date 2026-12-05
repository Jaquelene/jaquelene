import { cn } from "cn";
import { type ComponentProps, useLayoutEffect, useRef } from "react";
import { durationFor, emphasizedEasing } from "#ui/motion.ts";

const reducedMotion = "(prefers-reduced-motion: reduce)";

interface Props extends ComponentProps<"div"> {
  trigger: unknown;
}

export function SmoothHeight({ trigger, className, ...props }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const shown = useRef(trigger);
  const height = useRef<number | null>(null);
  const animation = useRef<Animation>(null);

  useLayoutEffect(() => {
    const element = box.current;
    if (!element || trigger === shown.current) return;
    shown.current = trigger;
    animation.current?.cancel();
    const from = height.current;
    const to = element.getBoundingClientRect().height;
    if (from === null || from === to || matchMedia(reducedMotion).matches) return;
    animation.current = element.animate(
      { height: [`${from}px`, `${to}px`], overflow: ["clip", "clip"] },
      {
        duration: durationFor(Math.abs(to - from), to < from ? "out" : "in"),
        easing: emphasizedEasing,
      },
    );
  }, [trigger]);

  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      height.current = element.getBoundingClientRect().height;
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <div {...props} ref={box} className={cn("flex min-h-0 flex-col", className)} />;
}
