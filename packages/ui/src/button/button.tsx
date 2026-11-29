import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";

export function Button({ className, ...props }: WithClassName<BaseButton.Props>) {
  return (
    <BaseButton
      {...props}
      className={cn(
        "inline-flex h-8 items-center justify-center rounded-md bg-foreground px-3 text-sm font-medium text-surface outline-offset-2 hover:opacity-90 data-disabled:pointer-events-none data-disabled:opacity-40",
        className,
      )}
    />
  );
}
