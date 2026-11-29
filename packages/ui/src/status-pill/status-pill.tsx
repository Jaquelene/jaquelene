import { cn } from "cn";
import type { ComponentProps } from "react";

export function StatusPill({ className, children, ...props }: ComponentProps<"span">) {
  return (
    <span
      {...props}
      className={cn(
        "inline-flex h-5 items-center gap-1.5 rounded-full bg-current/12 px-2 text-xs",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}
