import { Select } from "@base-ui/react/select";
import { cn } from "cn";
import { Button } from "#ui/button/button.tsx";
import type { WithClassName } from "#ui/class-name.ts";
import { popupItem, popupPositioning, popupSurface } from "#ui/popup.ts";

export const Root = Select.Root;

const optionText = "flex items-center gap-2";

export function Trigger({ className, ...props }: WithClassName<Select.Trigger.Props>) {
  return <Select.Trigger render={<Button />} {...props} className={className} />;
}

export function Value({ className, ...props }: WithClassName<Select.Value.Props>) {
  return <Select.Value {...props} className={cn(optionText, className)} />;
}

export function Icon({ className, ...props }: WithClassName<Select.Icon.Props>) {
  return <Select.Icon {...props} className={cn("text-muted", className)} />;
}

export function Content({ className, children, ...props }: WithClassName<Select.Popup.Props>) {
  return (
    <Select.Portal>
      <Select.Positioner {...popupPositioning} sideOffset={4}>
        <Select.Popup {...props} className={cn(popupSurface, "min-w-(--anchor-width)", className)}>
          <Select.List className="max-h-(--available-height) overflow-y-auto p-1">
            {children}
          </Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  );
}

export function Item({ className, ...props }: WithClassName<Select.Item.Props>) {
  return <Select.Item {...props} className={cn(popupItem, className)} />;
}

export function ItemText({ className, ...props }: WithClassName<Select.ItemText.Props>) {
  return <Select.ItemText {...props} className={cn(optionText, className)} />;
}

export function ItemIndicator({ className, ...props }: WithClassName<Select.ItemIndicator.Props>) {
  return <Select.ItemIndicator {...props} className={cn("ml-auto text-muted", className)} />;
}
