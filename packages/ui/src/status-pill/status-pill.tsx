import { cn } from "cn";
import type { ComponentProps } from "react";

export function StatusPill({ className, children, ...props }: ComponentProps<"span">) {
  return (
    <span
      {...props}
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full bg-current/12 px-2",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}
