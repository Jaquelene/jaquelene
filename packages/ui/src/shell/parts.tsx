import { cn } from "cn";
import {
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { IconButton, type IconButtonProps } from "#ui/icon-button/icon-button.tsx";
import { ResizeHandle } from "#ui/resize-handle/resize-handle.tsx";
import { ScrollArea } from "#ui/scroll-area/scroll-area.tsx";
import { ShellContext, type SidebarState, useShell } from "#ui/shell/context.ts";
import {
  clampSidebarWidth,
  defaultSidebarWidth,
  maxSidebarWidth,
  minSidebarWidth,
  sidebarWidthProperty,
} from "#ui/shell/sidebar-width.ts";

export { defaultSidebarWidth } from "#ui/shell/sidebar-width.ts";

const layoutTransition = "transition-[margin,padding] duration-200 ease-out";

interface RootProps extends Omit<ComponentProps<"div">, "ref" | "style"> {
  sidebar: SidebarState;
}

export function Root({ sidebar, className, ...props }: RootProps) {
  const sidebarId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [headerActions, setHeaderActions] = useState<HTMLElement | null>(null);
  const [sidebarContent, setSidebarContent] = useState<HTMLElement | null>(null);
  const width = clampSidebarWidth(sidebar.width);
  const style: CSSProperties & Record<typeof sidebarWidthProperty, string> = {
    [sidebarWidthProperty]: `${width}px`,
  };

  return (
    <ShellContext
      value={{
        ...sidebar,
        width,
        sidebarId,
        rootRef,
        headerActions,
        setHeaderActions,
        sidebarContent,
        setSidebarContent,
      }}
    >
      <div
        {...props}
        ref={rootRef}
        style={style}
        data-collapsed={sidebar.collapsed ? "" : undefined}
        className={cn(
          "group/shell flex h-dvh overflow-hidden bg-canvas [--shell-rail-width:--spacing(12)] data-resizing:cursor-col-resize",
          className,
        )}
      />
    </ShellContext>
  );
}

export function Rail({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      {...props}
      className={cn(
        "window-drag relative z-10 flex w-(--shell-rail-width) shrink-0 flex-col items-center bg-canvas pt-13 pb-2",
        className,
      )}
    />
  );
}

export function Sidebar({
  className,
  children,
  ...props
}: Omit<ComponentProps<"aside">, "id" | "inert">) {
  const { collapsed, sidebarId, width, onWidthChange, rootRef } = useShell();

  return (
    <aside
      {...props}
      id={sidebarId}
      inert={collapsed}
      className={cn(
        layoutTransition,
        "relative flex w-(--shell-sidebar-width) shrink-0 flex-col group-data-collapsed/shell:-ml-(--shell-sidebar-width) group-data-resizing/shell:transition-none",
        className,
      )}
    >
      {children}
      <ResizeHandle
        label="Resize sidebar"
        edge="right"
        target={rootRef}
        property={sidebarWidthProperty}
        value={width}
        min={minSidebarWidth}
        max={maxSidebarWidth}
        defaultValue={defaultSidebarWidth}
        onChange={onWidthChange}
      />
    </aside>
  );
}

export function SidebarHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      {...props}
      className={cn(
        "window-drag flex h-13 shrink-0 items-center justify-end px-2 pt-2.5",
        className,
      )}
    />
  );
}

export function SidebarContentSlot() {
  const { setSidebarContent } = useShell();
  return <div ref={setSidebarContent} className="flex min-h-0 flex-1 flex-col" />;
}

export function SidebarContent(
  props: Omit<ComponentProps<typeof ScrollArea>, "className" | "contentClassName">,
) {
  const { sidebarContent } = useShell();
  return (
    sidebarContent &&
    createPortal(
      <ScrollArea {...props} className="flex-1" contentClassName="px-2 pb-2" />,
      sidebarContent,
    )
  );
}

type SidebarToggleProps = Omit<IconButtonProps, "aria-controls" | "aria-expanded">;

export function SidebarToggle({ onClick, ...props }: SidebarToggleProps) {
  const { collapsed, onCollapsedChange, sidebarId } = useShell();

  return (
    <IconButton
      {...props}
      aria-controls={sidebarId}
      aria-expanded={!collapsed}
      onClick={(event) => {
        onClick?.(event);
        onCollapsedChange(!collapsed);
      }}
    />
  );
}

export function Column({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("flex min-w-0 flex-1 flex-col", className)} />;
}

export function Panel({ className, ...props }: ComponentProps<"main">) {
  return (
    <main
      {...props}
      className={cn(
        layoutTransition,
        "surface-panel my-2 mr-2 flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl group-data-collapsed/shell:ml-2",
        className,
      )}
    />
  );
}

export function PanelHeader({ className, children, ...props }: ComponentProps<"header">) {
  const { setHeaderActions } = useShell();

  return (
    <header
      {...props}
      className={cn(
        layoutTransition,
        "window-drag flex h-11 shrink-0 items-center gap-2 border-b border-line px-2 group-data-collapsed/shell:pl-[max(0.5rem,calc(env(titlebar-area-x,0px)-var(--shell-rail-width)-0.5rem))]",
        className,
      )}
    >
      {children}
      <div ref={setHeaderActions} className="ml-auto flex shrink-0 items-center gap-1.5" />
    </header>
  );
}

export function PanelHeaderActions({ children }: { children: ReactNode }) {
  const { headerActions } = useShell();
  return headerActions && createPortal(children, headerActions);
}

export function PanelContent({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("min-h-0 flex-1", className)} />;
}
