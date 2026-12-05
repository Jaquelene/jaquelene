import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import type { ReactNode } from "react";

export function Root({ children }: { children: ReactNode }) {
  return (
    <nav aria-label="Breadcrumbs" className="min-w-0">
      <ol className="flex items-center gap-0.5">{children}</ol>
    </nav>
  );
}

export function Item({ render, className, ...props }: useRender.ComponentProps<"a">) {
  const element = useRender({
    defaultTagName: "a",
    render,
    props: {
      ...props,
      className: cn(
        "interactive-quiet flex min-w-0 items-center gap-1.5 truncate rounded-md px-1.5 py-0.5 aria-[current=page]:text-foreground",
        className,
      ),
    },
  });

  return (
    <li className="group/crumb flex min-w-0 items-center gap-0.5">
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className="size-3 shrink-0 text-muted group-first/crumb:hidden"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M9 6l6 6-6 6" />
      </svg>
      {element}
    </li>
  );
}
