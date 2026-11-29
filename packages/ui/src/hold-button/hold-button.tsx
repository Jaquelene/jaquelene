import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import type { ComponentProps } from "react";
import { useHold } from "#ui/hold-button/use-hold.ts";

export function HoldButton({ className, children, onClick, ...props }: ComponentProps<"button">) {
  const { fill, handlers } = useHold();

  return (
    <button
      type="button"
      {...mergeProps<"button">(handlers, props)}
      onClick={(event) => {
        const isPointerClick = event.detail > 0;
        if (!isPointerClick) onClick?.(event);
      }}
      className={cn("relative isolate touch-none overflow-hidden", className)}
    >
      <span
        ref={fill}
        aria-hidden
        className="absolute inset-0 -z-10 origin-left scale-x-0 bg-current/15"
      />
      {children}
    </button>
  );
}
