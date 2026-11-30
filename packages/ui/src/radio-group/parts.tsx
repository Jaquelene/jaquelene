import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";

export const Root = RadioGroup;

export function Option({ className, children, ...props }: WithClassName<Radio.Root.Props>) {
  return (
    <Radio.Root
      {...props}
      className={cn("size-4 shrink-0 text-muted outline-none [&_svg]:size-4", className)}
    >
      <Radio.Indicator>{children}</Radio.Indicator>
    </Radio.Root>
  );
}
