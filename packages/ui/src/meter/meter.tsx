import { Meter as BaseMeter } from "@base-ui/react/meter";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";

export function Meter({ className, ...props }: WithClassName<BaseMeter.Root.Props>) {
  return (
    <BaseMeter.Root {...props} className={cn("text-accent", className)}>
      <BaseMeter.Track className="h-1 overflow-hidden rounded-full bg-fill">
        <BaseMeter.Indicator className="rounded-full bg-current transition-[width] duration-200 ease-out" />
      </BaseMeter.Track>
    </BaseMeter.Root>
  );
}
