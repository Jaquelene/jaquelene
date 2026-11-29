import { Button } from "@base-ui/react/button";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";
import { iconControl } from "#ui/icon-control.ts";

export interface IconButtonProps extends WithClassName<Button.Props> {
  "aria-label": string;
}

export function IconButton({ className, ...props }: IconButtonProps) {
  return (
    <Button
      {...props}
      className={cn(
        iconControl,
        "data-disabled:pointer-events-none data-disabled:opacity-40",
        className,
      )}
    />
  );
}
