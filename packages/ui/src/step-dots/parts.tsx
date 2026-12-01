import { Button } from "@base-ui/react/button";
import { cn } from "cn";
import type { ComponentProps, ReactNode } from "react";
import * as Tooltip from "#ui/tooltip/parts.tsx";

export function Root({ className, ...props }: ComponentProps<"ol">) {
  return <ol {...props} className={cn("flex", className)} />;
}

interface DotProps {
  label: string;
  isCurrent: boolean;
  isDone: boolean;
  doneIcon: ReactNode;
  disabled: boolean;
  onClick: () => void;
}

export function Dot({ label, isCurrent, isDone, doneIcon, disabled, onClick }: DotProps) {
  const showsIcon = isDone && !isCurrent;

  return (
    <li>
      <Tooltip.Root>
        <Tooltip.Trigger
          render={<Button focusableWhenDisabled disabled={disabled} />}
          aria-label={isDone ? `${label}, done` : label}
          aria-current={isCurrent ? "step" : undefined}
          className="group flex h-7 items-center rounded-full px-0.5 data-disabled:pointer-events-none data-disabled:opacity-40"
          onClick={onClick}
        >
          <span
            className={cn(
              "grid place-items-center transition-[width] duration-200 ease-out *:col-start-1 *:row-start-1",
              isCurrent ? "w-5" : "w-3.5",
            )}
          >
            <span
              className={cn(
                "h-1.5 rounded-full transition-[width,background-color,opacity] duration-200 ease-out",
                isCurrent ? "w-5 bg-accent" : "w-1.5 bg-track group-hover:bg-foreground",
                showsIcon && "opacity-0",
              )}
            />
            <span
              className={cn(
                "text-muted transition-[color,opacity] group-hover:text-foreground [&_svg]:size-3.5",
                !showsIcon && "opacity-0",
              )}
            >
              {doneIcon}
            </span>
          </span>
        </Tooltip.Trigger>
        <Tooltip.Content>{label}</Tooltip.Content>
      </Tooltip.Root>
    </li>
  );
}
