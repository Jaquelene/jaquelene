import { ContextMenu } from "@base-ui/react/context-menu";
import { Filter, Popup, type PopupProps } from "#ui/menu/filter.tsx";
import { positionerProps } from "#ui/popup.ts";

export function Root({ onOpenChange, ...props }: ContextMenu.Root.Props) {
  return (
    <Filter onOpenChange={onOpenChange}>
      {(resetOnOpen) => <ContextMenu.Root {...props} onOpenChange={resetOnOpen} />}
    </Filter>
  );
}

export const Trigger = ContextMenu.Trigger;

export function Content(props: PopupProps) {
  return (
    <ContextMenu.Portal>
      <ContextMenu.Positioner {...positionerProps}>
        <Popup {...props} />
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  );
}
