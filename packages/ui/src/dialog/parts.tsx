import { Dialog } from "@base-ui/react/dialog";
import { cn } from "cn";

export const Root = Dialog.Root;
export const Trigger = Dialog.Trigger;
export const Close = Dialog.Close;

interface ContentProps extends Omit<Dialog.Popup.Props, "className"> {
  className?: string;
}

export function Content({ className, ...props }: ContentProps) {
  return (
    <Dialog.Portal>
      <Dialog.Backdrop className="window-no-drag fixed inset-0 bg-black/40" />
      <Dialog.Popup
        {...props}
        className={cn(
          "window-no-drag fixed top-1/2 left-1/2 grid w-80 -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl border border-line bg-raised p-5 shadow-xl outline-none",
          className,
        )}
      />
    </Dialog.Portal>
  );
}

interface TitleProps extends Omit<Dialog.Title.Props, "className"> {
  className?: string;
}

export function Title({ className, ...props }: TitleProps) {
  return <Dialog.Title {...props} className={cn("text-base font-semibold", className)} />;
}
