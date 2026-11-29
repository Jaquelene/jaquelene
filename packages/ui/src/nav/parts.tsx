import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { createContext, use, useId, type ComponentProps } from "react";
import { iconControl } from "#ui/icon-control.ts";

const GroupLabelContext = createContext<string | undefined>(undefined);

export function Root({ className, ...props }: ComponentProps<"nav">) {
  return <nav {...props} className={cn("flex flex-col gap-px", className)} />;
}

export function Group({ className, ...props }: ComponentProps<"div">) {
  const labelId = useId();

  return (
    <GroupLabelContext value={labelId}>
      <div
        role="group"
        aria-labelledby={labelId}
        {...props}
        className={cn("flex flex-col gap-px pt-4", className)}
      />
    </GroupLabelContext>
  );
}

export function GroupLabel({ className, ...props }: Omit<ComponentProps<"div">, "id">) {
  return (
    <div {...props} id={use(GroupLabelContext)} className={cn("px-2 pb-1 text-muted", className)} />
  );
}

type LinkProps = useRender.ComponentProps<"a">;

function useLink({ render, className, ...props }: LinkProps, baseClassName: string) {
  return useRender({
    defaultTagName: "a",
    render,
    props: {
      ...props,
      className: cn(
        baseClassName,
        "aria-[current=page]:bg-selected aria-[current=page]:text-foreground",
        className,
      ),
    },
  });
}

export function Item(props: LinkProps) {
  return useLink(
    props,
    "interactive-quiet flex h-7 items-center gap-2 rounded-lg px-2 group-hover/row:wash group-hover/row:text-foreground group-has-aria-expanded/row:wash group-has-aria-expanded/row:text-foreground [&_svg]:size-4 [&_svg]:shrink-0",
  );
}

export function Row({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("group/row relative", className)} />;
}

export function RowAction({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      {...props}
      className={cn(
        "absolute inset-y-0 right-0 opacity-0 group-hover/row:opacity-100 group-has-focus-visible/row:opacity-100 group-has-aria-expanded/row:opacity-100",
        className,
      )}
    />
  );
}

export function IconItem(props: LinkProps & { "aria-label": string }) {
  return useLink(props, iconControl);
}
