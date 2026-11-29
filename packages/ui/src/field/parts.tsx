import { Field } from "@base-ui/react/field";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";

export function Root({ className, ...props }: WithClassName<Field.Root.Props>) {
  return <Field.Root {...props} className={cn("grid gap-1.5", className)} />;
}

export function Label({ className, ...props }: WithClassName<Field.Label.Props>) {
  return <Field.Label {...props} className={cn("justify-self-start font-medium", className)} />;
}

export function Input({ className, ...props }: WithClassName<Field.Control.Props>) {
  return (
    <Field.Control
      {...props}
      className={cn(
        "h-8 w-full rounded-md border border-line bg-surface px-2.5 text-sm placeholder:text-muted data-invalid:border-danger",
        className,
      )}
    />
  );
}

export function Error({ className, ...props }: WithClassName<Field.Error.Props>) {
  return <Field.Error {...props} className={cn("text-xs text-danger", className)} />;
}
