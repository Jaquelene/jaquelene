import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "cn";

interface ButtonProps extends Omit<BaseButton.Props, "className"> {
  className?: string;
}

export function Button({ className, ...props }: ButtonProps) {
  return (
    <BaseButton
      {...props}
      className={cn(
        "rounded-md bg-neutral-900 px-4 py-2 text-white hover:bg-neutral-700",
        className,
      )}
    />
  );
}
