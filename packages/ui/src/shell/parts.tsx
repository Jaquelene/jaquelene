import { Button } from "@base-ui/react/button";
import { cn } from "cn";
import { useId, useRef, type ComponentProps, type CSSProperties } from "react";
import type { WithClassName } from "#ui/class-name.ts";
import { ShellContext, useShell, type SidebarState } from "#ui/shell/context.ts";
import { iconControl } from "#ui/icon-control.ts";
import { ResizeHandle } from "#ui/shell/resize-handle.tsx";
import { clampSidebarWidth, sidebarWidthProperty } from "#ui/shell/sidebar-width.ts";

export { defaultSidebarWidth } from "#ui/shell/sidebar-width.ts";

const layoutTransition =
  "transition-[margin,padding] duration-200 ease-out motion-reduce:transition-none";

interface RootProps extends Omit<ComponentProps<"div">, "ref" | "style"> {
  sidebar: SidebarState;
}

export function Root({ sidebar, className, ...props }: RootProps) {
  const sidebarId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const width = clampSidebarWidth(sidebar.width);
  const style: CSSProperties & Record<typeof sidebarWidthProperty, string> = {
    [sidebarWidthProperty]: `${width}px`,
  };

  return (
    <ShellContext value={{ ...sidebar, width, sidebarId, rootRef }}>
      <div
        {...props}
        ref={rootRef}
        style={style}
        data-collapsed={sidebar.collapsed ? "" : undefined}
        className={cn(
          "group/shell flex h-dvh overflow-hidden bg-canvas data-resizing:cursor-col-resize data-resizing:select-none",
          className,
        )}
      />
    </ShellContext>
  );
}

export function Sidebar({
  className,
  children,
  ...props
}: Omit<ComponentProps<"aside">, "id" | "inert">) {
  const { collapsed, sidebarId } = useShell();

  return (
    <aside
      {...props}
      id={sidebarId}
      inert={collapsed}
      className={cn(
        layoutTransition,
        "relative flex w-(--shell-sidebar-width) shrink-0 flex-col select-none group-data-collapsed/shell:-ml-(--shell-sidebar-width) group-data-resizing/shell:transition-none",
        className,
      )}
    >
      {children}
      <ResizeHandle />
    </aside>
  );
}

export function SidebarHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      {...props}
      className={cn(
        "window-drag box-content flex h-11 shrink-0 items-center border-t border-transparent pt-2 pr-3 pl-[max(1rem,env(titlebar-area-x,0px))] font-medium",
        className,
      )}
    />
  );
}

export function SidebarContent({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("min-h-0 flex-1 overflow-y-auto px-2 pb-2", className)} />;
}

export function SidebarFooter({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("shrink-0 p-2", className)} />;
}

export function SidebarToggle({
  className,
  ...props
}: WithClassName<Omit<Button.Props, "onClick" | "aria-controls" | "aria-expanded">>) {
  const { collapsed, onCollapsedChange, sidebarId } = useShell();

  return (
    <Button
      aria-label="Toggle sidebar"
      {...props}
      aria-controls={sidebarId}
      aria-expanded={!collapsed}
      onClick={() => onCollapsedChange(!collapsed)}
      className={cn(iconControl, className)}
    />
  );
}

export function Panel({ className, ...props }: ComponentProps<"main">) {
  return (
    <main
      {...props}
      className={cn(
        layoutTransition,
        "my-2 mr-2 flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-xs group-data-collapsed/shell:ml-2",
        className,
      )}
    />
  );
}

export function PanelHeader({ className, ...props }: ComponentProps<"header">) {
  return (
    <header
      {...props}
      className={cn(
        layoutTransition,
        "window-drag flex h-11 shrink-0 items-center gap-2 border-b border-line px-2 select-none group-data-collapsed/shell:pl-[max(0.5rem,calc(env(titlebar-area-x,0px)-0.5rem))]",
        className,
      )}
    />
  );
}

export function PanelContent({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("min-h-0 flex-1 overflow-auto", className)} />;
}
