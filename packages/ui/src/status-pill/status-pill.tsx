import { cn } from "cn";
import type { ComponentProps } from "react";

interface Props extends ComponentProps<"span"> {
  pulse?: boolean;
}

export function StatusPill({ pulse, className, children, ...props }: Props) {
  return (
    <span
      {...props}
      className={cn(
        "inline-flex h-5 items-center gap-1.5 rounded-full bg-current/12 px-2 text-xs",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full bg-current", pulse && "animate-pulse")} />
      {children}
    </span>
  );
}
