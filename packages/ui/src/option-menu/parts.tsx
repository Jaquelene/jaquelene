import { cn } from "cn";
import type { ComponentProps } from "react";
import { menuSurface, popupItem } from "#ui/popup.ts";
import { ScrollArea } from "#ui/scroll-area/scroll-area.tsx";

export function Root({ className, children, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-popup=""
      role="listbox"
      {...props}
      className={cn(menuSurface, "w-72", className)}
      onMouseDown={(event) => event.preventDefault()}
    >
      <ScrollArea tabIndex={-1} className="max-h-80">
        {children}
      </ScrollArea>
    </div>
  );
}

export function Group({
  label,
  children,
}: {
  label: string;
  children: ComponentProps<"div">["children"];
}) {
  return (
    <div role="group" aria-label={label}>
      <div aria-hidden className="flex h-7 items-center px-2.5 text-muted">
        {label}
      </div>
      {children}
    </div>
  );
}

function keepInView(option: HTMLElement | null) {
  option?.scrollIntoView({ block: "nearest" });
}

interface OptionProps extends Omit<ComponentProps<"div">, "ref" | "role"> {
  highlighted: boolean;
  onHighlight: () => void;
}

export function Option({ highlighted, onHighlight, className, ...props }: OptionProps) {
  return (
    <div
      {...props}
      ref={highlighted ? keepInView : undefined}
      role="option"
      aria-selected={highlighted}
      data-highlighted={highlighted ? "" : undefined}
      className={cn(popupItem, className)}
      onPointerMove={({ movementX, movementY }) => {
        if (!highlighted && (movementX !== 0 || movementY !== 0)) onHighlight();
      }}
    />
  );
}

export function Detail({ className, ...props }: ComponentProps<"span">) {
  return <span {...props} className={cn("ml-auto shrink-0 pl-4 text-muted", className)} />;
}
