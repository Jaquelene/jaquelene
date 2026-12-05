import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Dialog } from "@base-ui/react/dialog";
import { Field as BaseField } from "@base-ui/react/field";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import type { ComponentProps } from "react";
import type { WithClassName } from "#ui/class-name.ts";
import { dialogRow, dialogRows } from "#ui/dialog-row.ts";
import { popupMotion } from "#ui/popup.ts";

export const Root = Dialog.Root;
export const AlertRoot = AlertDialog.Root;
export const Close = Dialog.Close;
export const createHandle = Dialog.createHandle;
export const createAlertHandle = AlertDialog.createHandle;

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
            "surface-overlay outer-rounded-2xl w-120 max-w-full overflow-hidden outline-none",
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
      className={cn("flex min-h-14 items-center px-5 font-medium", className)}
    />
  );
}

export function Subject({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      {...props}
      className={cn(
        "mx-5 mt-4 w-fit max-w-56 truncate rounded-full bg-fill px-2 py-0.5",
        className,
      )}
    />
  );
}

export function Description({ className, ...props }: WithClassName<Dialog.Description.Props>) {
  return (
    <Dialog.Description {...props} className={cn("flex min-h-14 items-center px-5", className)} />
  );
}

export function Field({ className, ...props }: WithClassName<BaseField.Root.Props>) {
  return <BaseField.Root {...props} className={cn("px-5", className)} />;
}

export function Input({ className, ...props }: WithClassName<BaseField.Control.Props>) {
  return (
    <BaseField.Control
      {...props}
      className={cn("h-14 w-full min-w-0 bg-transparent outline-none", className)}
    />
  );
}

export function Error({ className, ...props }: WithClassName<BaseField.Error.Props>) {
  return <BaseField.Error {...props} className={cn("pb-3 text-danger", className)} />;
}

export function Actions({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn(dialogRows, className)} />;
}

const tones = {
  quiet: "interactive-quiet",
  danger: "interactive text-danger",
};

interface ActionProps extends useRender.ComponentProps<"button"> {
  tone?: keyof typeof tones;
}

export function Action({ tone = "quiet", render, className, ...props }: ActionProps) {
  return useRender({
    defaultTagName: "button",
    render,
    props: {
      ...props,
      className: cn(
        dialogRow,
        tones[tone],
        "-outline-offset-2 disabled:pointer-events-none disabled:opacity-50",
        className,
      ),
    },
  });
}
