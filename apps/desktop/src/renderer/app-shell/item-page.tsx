import { ScrollArea } from "@jaquelene/ui/scroll-area";
import type { ReactNode } from "react";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";

export function ItemPage({ children }: { children: ReactNode }) {
  return (
    <ScrollArea
      className="h-full"
      contentClassName="mx-auto flex min-h-full max-w-2xl flex-col px-6 py-8"
      data-scroll-restoration-id={pageScrollId}
    >
      {children}
    </ScrollArea>
  );
}
