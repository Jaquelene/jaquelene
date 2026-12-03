import { cn } from "cn";
import type { ComponentProps } from "react";
import { type Shortcut, shortcutLabel } from "#ui/keyboard/index.ts";

interface Props extends Omit<ComponentProps<"kbd">, "children"> {
  shortcut: Shortcut;
}

export function Kbd({ shortcut, className, ...props }: Props) {
  return (
    <kbd
      {...props}
      className={cn(
        "grid h-4 min-w-4 place-items-center rounded-sm bg-fill px-1 font-sans",
        className,
      )}
    >
      {shortcutLabel(shortcut)}
    </kbd>
  );
}
