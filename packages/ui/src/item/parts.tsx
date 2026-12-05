import { Collapsible } from "@base-ui/react/collapsible";
import { Field } from "@base-ui/react/field";
import { cn } from "cn";
import type { ComponentProps, ReactNode } from "react";
import type { WithClassName } from "#ui/class-name.ts";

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

const dividers = "*:not-first:border-t *:not-first:border-line";

export function Group({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("surface-raised rounded-xl px-4", dividers, className)} />;
}

interface RevealProps {
  open: boolean;
  children: ReactNode;
}

const revealMotion =
  "h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-200 ease-[cubic-bezier(0.2,0,0,1)] data-ending-style:h-0 data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:h-0 data-starting-style:opacity-0";

function Reveal({ open, className, children }: RevealProps & { className: string }) {
  return (
    <Collapsible.Root open={open} className="contents">
      <Collapsible.Panel className={cn(revealMotion, className)}>{children}</Collapsible.Panel>
    </Collapsible.Root>
  );
}

export function RevealItems(props: RevealProps) {
  return <Reveal {...props} className={cn("border-t border-line", dividers)} />;
}

export function RevealSection({ children, ...props }: RevealProps) {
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
