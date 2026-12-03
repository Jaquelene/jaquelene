import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import type { ReactNode } from "react";

interface Props extends useRender.ComponentProps<"span"> {
  icon: ReactNode;
  label: string;
}

export function Chip({ icon, label, render, className, children, ...props }: Props) {
  return useRender({
    defaultTagName: "span",
    render,
    props: {
      ...props,
      className: cn(
        "inline-flex max-w-full items-center gap-1 rounded-md bg-fill px-1.5 indent-0 [&>svg]:size-3.5 [&>svg]:shrink-0 [&>svg]:text-muted",
        className,
      ),
      children: (
        <>
          {icon}
          <span className="truncate">{label}</span>
          {children}
        </>
      ),
    },
  });
}
