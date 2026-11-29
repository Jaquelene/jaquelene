import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";

const variants = {
  primary: "bg-foreground text-surface hover:opacity-90",
  secondary: "border border-line hover:bg-hover",
};

interface Props extends WithClassName<BaseButton.Props> {
  variant?: keyof typeof variants;
}

export function Button({ className, variant = "primary", ...props }: Props) {
  return (
    <BaseButton
      {...props}
      className={cn(
        "inline-flex h-8 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium outline-offset-2 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:size-4",
        variants[variant],
        className,
      )}
    />
  );
}
