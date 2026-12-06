import { Dialog } from "@base-ui/react/dialog";
import { cn } from "cn";
import { type ComponentProps, type KeyboardEventHandler, type ReactNode, useRef } from "react";

interface RootProps {
  open: boolean;
  onClose: () => void;
  onKeyDown?: KeyboardEventHandler<HTMLDivElement>;
  children: ReactNode;
}

export function Root({ open, onClose, onKeyDown, children }: RootProps) {
  const popup = useRef<HTMLDivElement>(null);

  return (
    <Dialog.Root open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <Dialog.Portal>
        <Dialog.Popup
          ref={popup}
          initialFocus={popup}
          onKeyDown={onKeyDown}
          className="fixed inset-0 flex flex-col bg-canvas outline-none transition-opacity duration-150 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0"
        >
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Header({ className, ...props }: ComponentProps<"header">) {
  return (
    <header
      {...props}
      className={cn(
        "window-drag grid h-13 shrink-0 grid-cols-[minmax(0,1fr)_minmax(0,auto)_minmax(max-content,1fr)] items-center gap-2 pt-2.5 pr-2 pl-[max(0.75rem,env(titlebar-area-x,0px))]",
        className,
      )}
    />
  );
}

export function Start({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("flex min-w-0 items-center gap-1", className)} />;
}

export function Title({ className, ...props }: ComponentProps<typeof Dialog.Title>) {
  return (
    <Dialog.Title
      {...props}
      className={cn("flex min-w-0 items-center justify-center gap-1 font-medium", className)}
    />
  );
}

export function End({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("flex items-center justify-self-end gap-1", className)} />;
}

export function Body({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("flex min-h-0 flex-1 gap-2 px-2 pb-2", className)} />;
}

export function Stage({ className, ...props }: ComponentProps<"main">) {
  return (
    <main
      {...props}
      className={cn(
        "surface-panel relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl",
        className,
      )}
    />
  );
}

export function Aside({ className, ...props }: ComponentProps<"aside">) {
  return <aside {...props} className={cn("flex min-h-0 shrink-0 flex-col gap-2", className)} />;
}
