import { createContext, type RefObject, use } from "react";

export interface SidebarState {
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
  width: number;
  onWidthChange: (width: number) => void;
}

interface ShellContextValue extends SidebarState {
  sidebarId: string;
  rootRef: RefObject<HTMLDivElement | null>;
  headerActions: HTMLElement | null;
  setHeaderActions: (element: HTMLElement | null) => void;
  sidebarHeader: HTMLElement | null;
  setSidebarHeader: (element: HTMLElement | null) => void;
  sidebarContent: HTMLElement | null;
  setSidebarContent: (element: HTMLElement | null) => void;
}

export const ShellContext = createContext<ShellContextValue | null>(null);

export function useShell() {
  const shell = use(ShellContext);
  if (!shell) throw new Error("Shell parts must be rendered inside Shell.Root");
  return shell;
}
