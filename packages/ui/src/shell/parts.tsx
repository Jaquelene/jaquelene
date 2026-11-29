import { Button } from "@base-ui/react/button";
import { cn } from "cn";
import { useRef, type ComponentProps, type CSSProperties } from "react";
import { ShellContext, useShell } from "#ui/shell/context.ts";
import { ResizeHandle } from "#ui/shell/resize-handle.tsx";
import { clampSidebarWidth, sidebarWidthProperty } from "#ui/shell/sidebar-width.ts";

export { defaultSidebarWidth } from "#ui/shell/sidebar-width.ts";

interface RootProps extends Omit<ComponentProps<"div">, "ref" | "style"> {
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
  width: number;
  onWidthChange: (width: number) => void;
}

export function Root({
  collapsed,
  onCollapsedChange,
  width: requestedWidth,
  onWidthChange,
  className,
  ...props
}: RootProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const width = clampSidebarWidth(requestedWidth);
  const style: CSSProperties & Record<typeof sidebarWidthProperty, string> = {
    [sidebarWidthProperty]: `${width}px`,
  };

  return (
    <ShellContext value={{ collapsed, onCollapsedChange, width, onWidthChange, rootRef }}>
      <div
        {...props}
        ref={rootRef}
        style={style}
        data-collapsed={collapsed ? "" : undefined}
        className={cn(
          "group/shell flex h-dvh overflow-hidden bg-canvas data-resizing:cursor-col-resize data-resizing:select-none",
          className,
        )}
      />
    </ShellContext>
  );
}

export function Sidebar({ className, children, ...props }: ComponentProps<"aside">) {
  const { collapsed } = useShell();

  return (
    <aside
      {...props}
      id="shell-sidebar"
      inert={collapsed}
      className={cn(
        "relative flex w-(--shell-sidebar-width) shrink-0 flex-col transition-[margin] duration-200 ease-out select-none group-data-collapsed/shell:-ml-(--shell-sidebar-width) group-data-resizing/shell:transition-none motion-reduce:transition-none",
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
        "window-drag flex h-13.25 shrink-0 items-center pt-2.25 pr-3 pl-[max(1rem,env(titlebar-area-x,0px))] font-medium",
        className,
      )}
    />
  );
}

export function SidebarContent({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("min-h-0 flex-1 overflow-y-auto px-2 pb-2", className)} />;
}

export function SidebarToggle({
  className,
  ...props
}: Omit<Button.Props, "className"> & { className?: string }) {
  const { collapsed, onCollapsedChange } = useShell();

  return (
    <Button
      aria-label="Toggle sidebar"
      {...props}
      aria-controls="shell-sidebar"
      aria-expanded={!collapsed}
      onClick={() => onCollapsedChange(!collapsed)}
      className={cn(
        "grid size-7 shrink-0 place-items-center rounded-md text-muted outline-focus hover:bg-hover hover:text-foreground focus-visible:outline-2 [&_svg]:size-4",
        className,
      )}
    />
  );
}

export function Panel({ className, ...props }: ComponentProps<"main">) {
  return (
    <main
      {...props}
      className={cn(
        "my-2 mr-2 flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-xs transition-[margin] duration-200 ease-out group-data-collapsed/shell:ml-2 motion-reduce:transition-none",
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
        "window-drag flex h-11 shrink-0 items-center gap-2 border-b border-line px-2 transition-[padding] duration-200 ease-out select-none group-data-collapsed/shell:pl-[max(0.5rem,calc(env(titlebar-area-x,0px)-0.5rem))] motion-reduce:transition-none",
        className,
      )}
    />
  );
}

export function PanelContent({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("min-h-0 flex-1 overflow-auto", className)} />;
}
