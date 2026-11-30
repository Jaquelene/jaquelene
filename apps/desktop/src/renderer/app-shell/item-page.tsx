import { ScrollArea } from "@jaquelene/ui/scroll-area";
import type { ReactNode } from "react";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";

export function ItemPage({ children }: { children: ReactNode }) {
  return (
    <ScrollArea
      className="h-full"
      contentClassName="mx-auto max-w-2xl px-6 py-8"
      data-scroll-restoration-id={pageScrollId}
    >
      {children}
    </ScrollArea>
  );
}
