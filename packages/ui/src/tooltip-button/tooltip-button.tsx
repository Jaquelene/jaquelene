import type { ComponentProps } from "react";
import { IconButton, type IconButtonProps } from "#ui/icon-button/icon-button.tsx";
import { Kbd } from "#ui/kbd/kbd.tsx";
import { type Shortcut, shortcutAria } from "#ui/keyboard/index.ts";
import * as Tooltip from "#ui/tooltip/parts.tsx";

interface Props
  extends
    Omit<IconButtonProps, "aria-label">,
    Pick<ComponentProps<typeof Tooltip.Content>, "side"> {
  label: string;
  shortcut?: Shortcut;
}

export function TooltipButton({ label, shortcut, side, children, ...props }: Props) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <IconButton
            {...props}
            aria-label={label}
            aria-keyshortcuts={shortcut && shortcutAria(shortcut)}
          />
        }
      >
        {children}
      </Tooltip.Trigger>
      <Tooltip.Content side={side}>
        {label}
        {shortcut && <Kbd shortcut={shortcut} />}
      </Tooltip.Content>
    </Tooltip.Root>
  );
}
