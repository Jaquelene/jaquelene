import { createContext, use, type RefObject } from "react";

interface ShellContextValue {
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
  width: number;
  onWidthChange: (width: number) => void;
  rootRef: RefObject<HTMLDivElement | null>;
}

export const ShellContext = createContext<ShellContextValue | null>(null);

export function useShell() {
  const shell = use(ShellContext);
  if (!shell) throw new Error("Shell parts must be rendered inside Shell.Root");
  return shell;
}
