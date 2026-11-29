import { Field } from "@base-ui/react/field";
import { cn } from "cn";
import type { ComponentProps } from "react";
import type { WithClassName } from "#ui/class-name.ts";

export function Group({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      {...props}
      className={cn("divide-y divide-line rounded-xl border border-line bg-raised px-4", className)}
    />
  );
}

export function Root({ className, ...props }: WithClassName<Field.Root.Props>) {
  return (
    <Field.Root
      {...props}
      className={cn("flex items-center justify-between gap-6 py-3.5", className)}
    />
  );
}

export function Content({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("grid min-w-0 gap-0.5", className)} />;
}

export function Label({ className, ...props }: WithClassName<Field.Label.Props>) {
  return <Field.Label {...props} className={cn("justify-self-start", className)} />;
}

export function Title({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={className} />;
}

export function Description({ className, ...props }: WithClassName<Field.Description.Props>) {
  return <Field.Description {...props} className={cn("text-xs text-muted", className)} />;
}

export function Control({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("flex shrink-0 items-center", className)} />;
}
