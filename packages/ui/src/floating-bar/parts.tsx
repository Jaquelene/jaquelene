import { cn } from "cn";
import type { ComponentProps } from "react";

export function Root({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      {...props}
      className={cn(
        "surface-overlay absolute left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-xl p-1.5 transition-[opacity,scale] duration-150 ease-out starting:scale-95 starting:opacity-0 motion-reduce:transition-none",
        className,
      )}
    />
  );
}

export function Separator() {
  return <div role="separator" aria-orientation="vertical" className="mx-0.5 h-5 w-px bg-line" />;
}
