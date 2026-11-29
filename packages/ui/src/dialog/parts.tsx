import { Dialog } from "@base-ui/react/dialog";
import { Field as BaseField } from "@base-ui/react/field";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import type { ComponentProps } from "react";
import type { WithClassName } from "#ui/class-name.ts";
import { popupMotion } from "#ui/popup-motion.ts";

export const Root = Dialog.Root;
export const Trigger = Dialog.Trigger;
export const Close = Dialog.Close;

const timing = "duration-200 ease-out data-ending-style:duration-150 data-ending-style:ease-in";

export function Content({ className, ...props }: WithClassName<Dialog.Popup.Props>) {
  return (
    <Dialog.Portal>
      <Dialog.Backdrop
        className={cn(
          timing,
          "window-no-drag fixed inset-0 bg-blanket transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0",
        )}
      />
      <Dialog.Viewport className="fixed inset-0 flex flex-col items-center p-4 before:max-h-[12vh] before:grow after:grow">
        <Dialog.Popup
          {...props}
          className={cn(
            popupMotion,
            timing,
            "w-120 max-w-full overflow-hidden rounded-2xl bg-overlay shadow-overlay outline-none",
            className,
          )}
        />
      </Dialog.Viewport>
    </Dialog.Portal>
  );
}

export function Title({ className, ...props }: WithClassName<Dialog.Title.Props>) {
  return (
    <Dialog.Title
      {...props}
      className={cn("flex min-h-14 items-center px-5 text-base", className)}
    />
  );
}

export function Field({ className, ...props }: WithClassName<BaseField.Root.Props>) {
  return <BaseField.Root {...props} className={cn("px-5", className)} />;
}

export function Input({ className, ...props }: WithClassName<BaseField.Control.Props>) {
  return (
    <BaseField.Control
      {...props}
      className={cn(
        "h-14 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted",
        className,
      )}
    />
  );
}

export function Error({ className, ...props }: WithClassName<BaseField.Error.Props>) {
  return <BaseField.Error {...props} className={cn("pb-3 text-xs text-danger", className)} />;
}

export function Actions({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("grid gap-0.5 px-2 pb-2", className)} />;
}

export function Action({ render, className, ...props }: useRender.ComponentProps<"button">) {
  return useRender({
    defaultTagName: "button",
    render,
    props: {
      ...props,
      className: cn(
        "flex h-11 w-full cursor-(--control-cursor) items-center gap-3 rounded-lg px-3 text-left -outline-offset-2 select-none hover:bg-hover disabled:pointer-events-none disabled:text-muted [&_svg]:size-4 [&_svg]:shrink-0",
        className,
      ),
    },
  });
}
