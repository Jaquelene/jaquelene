import { Dialog } from "@base-ui/react/dialog";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";

export const Root = Dialog.Root;
export const Trigger = Dialog.Trigger;
export const Close = Dialog.Close;

export function Content({ className, ...props }: WithClassName<Dialog.Popup.Props>) {
  return (
    <Dialog.Portal>
      <Dialog.Backdrop className="window-no-drag fixed inset-0 bg-black/40" />
      <Dialog.Popup
        {...props}
        className={cn(
          "fixed top-1/2 left-1/2 grid w-80 -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl border border-line bg-raised p-5 shadow-xl outline-none",
          className,
        )}
      />
    </Dialog.Portal>
  );
}

export function Title({ className, ...props }: WithClassName<Dialog.Title.Props>) {
  return <Dialog.Title {...props} className={cn("text-base font-semibold", className)} />;
}
