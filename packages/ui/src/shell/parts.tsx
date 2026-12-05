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
import { usePeek } from "#ui/shell/use-peek.ts";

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
        data-floating={sidebar.floating ? "" : undefined}
        className={cn(
          "group/shell relative flex h-dvh overflow-hidden bg-canvas data-resizing:cursor-col-resize",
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
}: Omit<ComponentProps<"aside">, "id" | "inert" | "ref" | "tabIndex">) {
  const { floating, open, onOpenChange, sidebarId, width, onWidthChange, rootRef } = useShell();
  const sidebarRef = useRef<HTMLElement>(null);
  const peek = usePeek({ floating, open, onOpenChange, sidebarId, rootRef, sidebarRef });

  return (
    <>
      {floating && (
        <div aria-hidden {...peek.edgeProps} className="absolute top-13 bottom-0 left-0 z-20 w-2" />
      )}
      <aside
        {...props}
        {...peek.sidebarProps}
        ref={sidebarRef}
        id={sidebarId}
        tabIndex={-1}
        inert={floating && !open}
        data-open={floating && open ? "" : undefined}
        className={cn(
          "relative flex w-(--shell-sidebar-width) shrink-0 flex-col outline-none transition-[margin,translate,box-shadow] duration-200 ease-out group-data-resizing/shell:transition-none",
          "group-data-floating/shell:z-30 group-data-floating/shell:my-2 group-data-floating/shell:-ml-(--shell-sidebar-width) group-data-floating/shell:rounded-xl group-data-floating/shell:bg-canvas",
          "data-open:translate-x-[calc(100%+var(--spacing)*2)] data-open:shadow-overlay",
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
    </>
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

export function SidebarFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div {...props} className={cn("flex shrink-0 items-center justify-between p-2", className)} />
  );
}

type SidebarToggleProps = Omit<IconButtonProps, "aria-controls" | "aria-expanded">;

export function SidebarToggle({ onClick, ...props }: SidebarToggleProps) {
  const { open, onOpenChange, sidebarId } = useShell();

  return (
    <IconButton
      {...props}
      aria-controls={sidebarId}
      aria-expanded={open}
      onClick={(event) => {
        onClick?.(event);
        onOpenChange(!open);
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
        "surface-panel my-2 mr-2 flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl group-data-floating/shell:ml-2",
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
        "window-drag flex h-11 shrink-0 items-center gap-2 border-b border-line px-2 group-data-floating/shell:pl-[max(0.5rem,calc(env(titlebar-area-x,0px)-0.5rem))]",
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
