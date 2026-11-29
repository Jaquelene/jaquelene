import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";

export function Button({ className, ...props }: WithClassName<BaseButton.Props>) {
  return (
    <BaseButton
      {...props}
      className={cn(
        "inline-flex h-7 items-center justify-center gap-1.5 rounded-lg border border-edge bg-control px-2.5 shadow-xs select-none hover:bg-control-hover data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:size-4",
        className,
      )}
    />
  );
}
