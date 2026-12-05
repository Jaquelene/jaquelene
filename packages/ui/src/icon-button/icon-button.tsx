import { Button } from "@base-ui/react/button";
import { cn } from "cn";
import { actionVariants } from "#ui/action-variants.ts";
import type { WithClassName } from "#ui/class-name.ts";
import { iconControl } from "#ui/icon-control.ts";

export interface IconButtonProps extends WithClassName<Button.Props> {
  "aria-label": string;
  variant?: keyof typeof actionVariants;
}

export function IconButton({ variant = "ghost", className, ...props }: IconButtonProps) {
  return (
    <Button
      {...props}
      className={cn(
        iconControl,
        actionVariants[variant],
        "data-disabled:pointer-events-none data-disabled:opacity-40",
        className,
      )}
    />
  );
}
