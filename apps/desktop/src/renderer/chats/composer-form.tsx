import ArrowUp02Icon from "@hugeicons-pro/core-stroke-rounded/ArrowUp02Icon";
import StopIcon from "@hugeicons-pro/core-stroke-rounded/StopIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { Tooltip } from "@jaquelene/ui/tooltip";
import type { KeyboardEvent, ReactNode, RefObject, SubmitEvent } from "react";

interface Props {
  placeholder: string;
  text: string;
  canSend: boolean;
  onTextChange: (text: string) => void;
  onSend: () => void;
  onStop?: () => void;
  autoFocus?: boolean;
  textareaRef?: RefObject<HTMLTextAreaElement | null>;
  actions?: ReactNode;
}

export function ComposerForm({
  placeholder,
  text,
  canSend,
  onTextChange,
  onSend,
  onStop,
  autoFocus,
  textareaRef,
  actions,
}: Props) {
  function submit(event: SubmitEvent) {
    event.preventDefault();
    onSend();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") onStop?.();
    if (event.key !== "Enter" || event.shiftKey) return;
    event.preventDefault();
    onSend();
  }

  return (
    <form className="surface-raised grid gap-2 rounded-2xl p-3" onSubmit={submit}>
      <ScrollArea tabIndex={-1} className="max-h-[35dvh]">
        <textarea
          ref={textareaRef}
          autoFocus={autoFocus}
          aria-label="Message"
          className="block field-sizing-content min-h-12 w-full resize-none overflow-hidden bg-transparent px-1 chat-text outline-none placeholder:text-muted"
          placeholder={placeholder}
          value={text}
          onChange={(event) => onTextChange(event.currentTarget.value)}
          onKeyDown={handleKeyDown}
        />
      </ScrollArea>
      <div className="flex items-center justify-end gap-1">
        {actions}
        <Tooltip.Root>
          <Tooltip.Trigger
            render={
              <IconButton
                type={onStop ? "button" : "submit"}
                aria-label={onStop ? "Stop" : "Send"}
                disabled={!onStop && !canSend}
                onClick={onStop}
              />
            }
          >
            <HugeiconsIcon icon={onStop ? StopIcon : ArrowUp02Icon} />
          </Tooltip.Trigger>
          <Tooltip.Content>
            {onStop ? "Stop" : "Send"}
            <Tooltip.Shortcut>{onStop ? "Esc" : "↵"}</Tooltip.Shortcut>
          </Tooltip.Content>
        </Tooltip.Root>
      </div>
    </form>
  );
}
