import { cn } from "cn";
import type { ComponentProps } from "react";
import * as Tooltip from "#ui/tooltip/parts.tsx";

export function Root({ className, ...props }: ComponentProps<"ol">) {
  return <ol {...props} className={cn("flex", className)} />;
}

interface DotProps {
  label: string;
  isCurrent: boolean;
  isDone: boolean;
  onClick: () => void;
}

export function Dot({ label, isCurrent, isDone, onClick }: DotProps) {
  return (
    <li>
      <Tooltip.Root>
        <Tooltip.Trigger
          aria-label={isDone ? `${label}, done` : label}
          aria-current={isCurrent ? "step" : undefined}
          className="group grid h-7 place-items-center rounded-full px-1"
          onClick={onClick}
        >
          <span
            className={cn(
              "h-1.5 rounded-full transition-[width,background-color] duration-200 ease-out",
              isCurrent ? "w-5 bg-accent" : "w-1.5 group-hover:bg-foreground",
              !isCurrent && (isDone ? "bg-muted" : "bg-track/50"),
            )}
          />
        </Tooltip.Trigger>
        <Tooltip.Content>{label}</Tooltip.Content>
      </Tooltip.Root>
    </li>
  );
}
