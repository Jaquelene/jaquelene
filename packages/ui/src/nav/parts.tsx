import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import type { ComponentProps } from "react";

export function Root({ className, ...props }: ComponentProps<"nav">) {
  return <nav {...props} className={cn("grid gap-px", className)} />;
}

export function Item({ render, ...props }: useRender.ComponentProps<"a">) {
  return useRender({
    defaultTagName: "a",
    render,
    props: mergeProps<"a">(
      {
        className:
          "flex h-7 items-center gap-2 rounded-md px-2 font-medium text-muted outline-focus hover:bg-hover hover:text-foreground focus-visible:outline-2 aria-[current=page]:bg-selected aria-[current=page]:text-foreground [&_svg]:size-4 [&_svg]:shrink-0",
      },
      props,
    ),
  });
}
