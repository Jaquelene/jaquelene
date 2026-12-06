import { Shell } from "@jaquelene/ui/shell";
import type { ReactNode } from "react";

export function HeaderActions({ children }: { children: ReactNode }) {
  return <Shell.PanelHeaderActions>{children}</Shell.PanelHeaderActions>;
}
