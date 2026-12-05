import { ScrollArea as BaseScrollArea } from "@base-ui/react/scroll-area";
import { cn } from "cn";
import type { ReactNode } from "react";
import type { WithClassName } from "#ui/class-name.ts";

interface Props extends WithClassName<BaseScrollArea.Viewport.Props> {
  contentClassName?: string;
  footer?: ReactNode;
}

export function ScrollArea({ className, contentClassName, footer, children, ...props }: Props) {
  return (
    <BaseScrollArea.Root className={cn("relative flex min-h-0 flex-col", className)}>
      <BaseScrollArea.Viewport
        {...props}
        className="min-h-0 flex-1 scroll-fade-y overscroll-contain -outline-offset-2 not-data-has-overflow-x:not-data-has-overflow-y:outline-none"
      >
        <BaseScrollArea.Content className={contentClassName} style={{ minWidth: 0 }}>
          {children}
        </BaseScrollArea.Content>
      </BaseScrollArea.Viewport>
      {footer}
      <BaseScrollArea.Scrollbar className="m-1 flex w-1 justify-center opacity-0 transition-opacity data-hovering:opacity-100 data-scrolling:opacity-100">
        <BaseScrollArea.Thumb className="w-full rounded-full bg-track" />
      </BaseScrollArea.Scrollbar>
    </BaseScrollArea.Root>
  );
}
