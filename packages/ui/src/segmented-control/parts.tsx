import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";

export function Root<Value>({ className, ...props }: WithClassName<RadioGroup.Props<Value>>) {
  return (
    <RadioGroup
      {...props}
      className={cn("flex w-fit gap-0.5 outer-rounded-lg bg-fill p-0.5", className)}
    />
  );
}

export function Item<Value>({ className, ...props }: WithClassName<Radio.Root.Props<Value>>) {
  return (
    <Radio.Root
      {...props}
      className={cn(
        "flex h-6 items-center inner-rounded-0.5 px-2.5 text-muted select-none hover:text-foreground data-checked:bg-control data-checked:text-foreground data-checked:shadow-xs",
        className,
      )}
    />
  );
}
