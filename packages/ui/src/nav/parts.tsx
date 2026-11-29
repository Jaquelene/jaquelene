import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { createContext, use, useId, type ComponentProps } from "react";
import { iconControl } from "#ui/icon-control.ts";

const GroupLabelContext = createContext<string | undefined>(undefined);
const navLink =
  "cursor-(--control-cursor) aria-[current=page]:bg-selected aria-[current=page]:text-foreground";

export function Root({ className, ...props }: ComponentProps<"nav">) {
  return <nav {...props} className={cn("grid gap-px", className)} />;
}

export function Group({ className, ...props }: ComponentProps<"div">) {
  const labelId = useId();

  return (
    <GroupLabelContext value={labelId}>
      <div
        role="group"
        aria-labelledby={labelId}
        {...props}
        className={cn("grid gap-px pt-4", className)}
      />
    </GroupLabelContext>
  );
}

export function GroupLabel({ className, ...props }: Omit<ComponentProps<"div">, "id">) {
  return (
    <div
      {...props}
      id={use(GroupLabelContext)}
      className={cn("px-2 pb-1 text-xs font-medium text-muted", className)}
    />
  );
}

export function Item({ render, className, ...props }: useRender.ComponentProps<"a">) {
  return useRender({
    defaultTagName: "a",
    render,
    props: {
      ...props,
      className: cn(
        "flex h-7 items-center gap-2 rounded-md px-2 font-medium text-muted hover:bg-hover hover:text-foreground [&_svg]:size-4 [&_svg]:shrink-0",
        navLink,
        className,
      ),
    },
  });
}

interface IconItemProps extends useRender.ComponentProps<"a"> {
  "aria-label": string;
}

export function IconItem({ render, className, ...props }: IconItemProps) {
  return useRender({
    defaultTagName: "a",
    render,
    props: { ...props, className: cn(iconControl, navLink, className) },
  });
}
