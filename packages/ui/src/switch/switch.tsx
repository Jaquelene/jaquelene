import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";

export function Switch({
  className,
  ...props
}: WithClassName<Omit<BaseSwitch.Root.Props, "children">>) {
  return (
    <BaseSwitch.Root
      {...props}
      className={cn(
        "inline-flex h-5 w-8 shrink-0 rounded-full bg-track p-0.5 outline-offset-2 transition-colors duration-150 data-checked:bg-accent",
        className,
      )}
    >
      <BaseSwitch.Thumb className="size-4 rounded-full bg-white shadow-xs transition-[translate,background-color] duration-150 data-checked:translate-x-3 data-checked:bg-on-accent" />
    </BaseSwitch.Root>
  );
}
