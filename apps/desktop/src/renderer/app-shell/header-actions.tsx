import { Shell } from "@jaquelene/ui/shell";
import { createContext, type ReactNode, use } from "react";
import { createPortal } from "react-dom";

export const HeaderActionsTarget = createContext<HTMLElement | null | undefined>(undefined);

export function HeaderActions({ children }: { children: ReactNode }) {
  const target = use(HeaderActionsTarget);
  if (target === undefined) return <Shell.PanelHeaderActions>{children}</Shell.PanelHeaderActions>;
  return target && createPortal(children, target);
}
