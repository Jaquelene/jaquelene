import { Field } from "@base-ui/react/field";
import { cn } from "cn";
import type { ComponentProps } from "react";
import type { WithClassName } from "#ui/class-name.ts";

export function Sections({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("grid gap-6", className)} />;
}

export function Section({ className, ...props }: ComponentProps<"section">) {
  return <section {...props} className={cn("grid gap-2", className)} />;
}

export function SectionTitle({ className, ...props }: ComponentProps<"h2">) {
  return <Title {...props} className={cn("flex items-center gap-2 px-4", className)} />;
}

export function Group({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      {...props}
      className={cn("surface-raised divide-y divide-line rounded-xl px-4", className)}
    />
  );
}

export function Body({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("grid gap-4 py-4", className)} />;
}

export function Header({ className, ...props }: ComponentProps<"header">) {
  return <header {...props} className={cn("flex justify-between gap-6", className)} />;
}

export function Title({ className, ...props }: ComponentProps<"h2">) {
  return <h2 {...props} className={cn("font-medium", className)} />;
}

export function Subtitle({ className, ...props }: ComponentProps<"p">) {
  return <p {...props} className={cn("text-muted", className)} />;
}

export function Root({ className, ...props }: WithClassName<Field.Root.Props>) {
  return (
    <Field.Root
      {...props}
      className={cn("flex min-h-16 items-center justify-between gap-6 py-2", className)}
    />
  );
}

export function Choice({ className, ...props }: ComponentProps<"label">) {
  return (
    <label
      {...props}
      className={cn(
        "interactive relative -mx-4 flex min-h-16 items-center justify-between gap-6 px-4 py-2 -outline-offset-2 outline-accent first:rounded-t-xl last:rounded-b-xl has-focus-visible:outline-2",
        className,
      )}
    />
  );
}

export function Content({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("grid min-w-0 gap-0.5", className)} />;
}

export function Label({ className, ...props }: WithClassName<Field.Label.Props>) {
  return <Field.Label {...props} className={cn("justify-self-start", className)} />;
}

export function Description({ className, ...props }: WithClassName<Field.Description.Props>) {
  return <Field.Description {...props} className={cn("text-muted", className)} />;
}

export function Control({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("flex shrink-0 items-center gap-1.5", className)} />;
}
