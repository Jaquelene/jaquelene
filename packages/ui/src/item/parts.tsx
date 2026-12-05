import { Field } from "@base-ui/react/field";
import { cn } from "cn";
import type { ComponentProps } from "react";
import type { WithClassName } from "#ui/class-name.ts";
import { Reveal, type RevealProps } from "#ui/reveal/reveal.tsx";

export function Sections({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      {...props}
      className={cn("grid gap-(--sections-gap) [--sections-gap:--spacing(6)]", className)}
    />
  );
}

export function Section({ className, ...props }: ComponentProps<"section">) {
  return <section {...props} className={cn("grid gap-2", className)} />;
}

export function SectionTitle({ className, ...props }: ComponentProps<"h2">) {
  return <Title {...props} className={cn("flex items-center gap-2 px-4", className)} />;
}

const dividers = "*:not-first:border-t *:not-first:border-line *:bg-clip-padding";

export function Group({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("surface-raised rounded-xl px-4", dividers, className)} />;
}

export function RevealItems(props: Omit<RevealProps, "className">) {
  return <Reveal {...props} className={cn("border-t border-line", dividers)} />;
}

export function RevealSection({ children, ...props }: Omit<RevealProps, "className">) {
  return (
    <Reveal {...props} className="-mt-(--sections-gap)">
      <Section className="pt-(--sections-gap)">{children}</Section>
    </Reveal>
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
