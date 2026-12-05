import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "cn";
import { actionVariants } from "#ui/action-variants.ts";
import type { WithClassName } from "#ui/class-name.ts";

const variants = {
  control: "interactive surface-control",
  ...actionVariants,
};

interface Props extends WithClassName<BaseButton.Props> {
  variant?: keyof typeof variants;
}

export function Button({ variant = "control", className, ...props }: Props) {
  return (
    <BaseButton
      {...props}
      className={cn(
        "inline-flex h-7 items-center justify-center gap-1.5 rounded-lg px-2.5 whitespace-nowrap data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:size-4",
        variants[variant],
        className,
      )}
    />
  );
}
