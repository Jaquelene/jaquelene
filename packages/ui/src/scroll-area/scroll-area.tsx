import { ScrollArea as BaseScrollArea } from "@base-ui/react/scroll-area";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";

interface Props extends WithClassName<BaseScrollArea.Viewport.Props> {
  contentClassName?: string;
  fade?: boolean;
}

export function ScrollArea({
  className,
  contentClassName,
  fade = true,
  children,
  ...props
}: Props) {
  return (
    <BaseScrollArea.Root className={cn("relative flex min-h-0 flex-col", className)}>
      <BaseScrollArea.Viewport
        {...props}
        className={cn(
          "min-h-0 flex-1 data-has-overflow-y:overscroll-contain -outline-offset-2",
          fade && "scroll-fade-y",
        )}
      >
        <BaseScrollArea.Content className={contentClassName} style={{ minWidth: 0 }}>
          {children}
        </BaseScrollArea.Content>
      </BaseScrollArea.Viewport>
      <BaseScrollArea.Scrollbar className="m-1 flex w-1 justify-center opacity-0 transition-opacity data-hovering:opacity-100 data-scrolling:opacity-100">
        <BaseScrollArea.Thumb className="w-full rounded-full bg-track" />
      </BaseScrollArea.Scrollbar>
    </BaseScrollArea.Root>
  );
}
