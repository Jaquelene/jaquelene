import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";

export function Button({ className, ...props }: WithClassName<BaseButton.Props>) {
  return (
    <BaseButton
      {...props}
      className={cn(
        "surface-control interactive inline-flex h-7 items-center justify-center gap-1.5 rounded-lg px-2.5 select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:size-4",
        className,
      )}
    />
  );
}
