import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { createContext, use, useId, type ComponentProps } from "react";
import { IconButton, type IconButtonProps } from "#ui/icon-button/icon-button.tsx";
import { iconControl } from "#ui/icon-control.ts";

const GroupLabelContext = createContext<string | undefined>(undefined);

export function Root({ className, ...props }: ComponentProps<"nav">) {
  return <nav {...props} className={cn("grid grid-cols-1 gap-px", className)} />;
}

export function Group({ className, ...props }: ComponentProps<"div">) {
  const labelId = useId();

  return (
    <GroupLabelContext value={labelId}>
      <div
        role="group"
        aria-labelledby={labelId}
        {...props}
        className={cn("grid grid-cols-1 gap-px pt-4", className)}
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

interface ItemProps extends LinkProps {
  selected?: boolean;
}

export function Item({ selected, className, ...props }: ItemProps) {
  return useLink(
    {
      "aria-description": selected ? "Selected" : undefined,
      ...props,
      className: cn(
        selected && "bg-selected text-foreground",
        selected === false && "aria-[current=page]:bg-transparent",
        className,
      ),
    },
    "interactive-quiet flex h-7 items-center gap-2 rounded-lg px-2 group-hover/row:wash group-hover/row:text-foreground group-data-active/row:wash group-data-active/row:text-foreground [&_svg]:size-4 [&_svg]:shrink-0",
  );
}

interface RowProps extends ComponentProps<"div"> {
  active?: boolean;
}

export function Row({ active, className, ...props }: RowProps) {
  return (
    <div
      {...props}
      data-active={active ? "" : undefined}
      className={cn("group/row relative [&>a]:pr-8", className)}
    />
  );
}

export function RowAction({ className, ...props }: IconButtonProps) {
  return (
    <IconButton
      {...props}
      className={cn(
        "absolute inset-y-0 right-0 opacity-0 group-hover/row:opacity-100 group-has-focus-visible/row:opacity-100 group-data-active/row:opacity-100",
        className,
      )}
    />
  );
}

export function IconItem(props: LinkProps & { "aria-label": string }) {
  return useLink(props, iconControl);
}
