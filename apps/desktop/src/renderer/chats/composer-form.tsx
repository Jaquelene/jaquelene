import ArrowUp02Icon from "@hugeicons-pro/core-stroke-rounded/ArrowUp02Icon";
import StopIcon from "@hugeicons-pro/core-stroke-rounded/StopIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { Tooltip } from "@jaquelene/ui/tooltip";
import {
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  type SubmitEvent,
  useState,
} from "react";

interface Props {
  placeholder: string;
  autoFocus?: boolean;
  textareaRef?: RefObject<HTMLTextAreaElement | null>;
  actions?: ReactNode;
  onSend?: (text: string) => Promise<unknown>;
  onStop?: () => void;
}

export function ComposerForm({
  placeholder,
  autoFocus,
  textareaRef,
  actions,
  onSend,
  onStop,
}: Props) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const message = text.trim();
  const canSend = message !== "" && onSend !== undefined && !sending && !onStop;

  async function send() {
    if (!canSend) return;
    setText("");
    setSending(true);
    setFailed(false);
    try {
      await onSend(message);
    } catch {
      setText((typed) => (typed === "" ? message : `${message}\n\n${typed}`));
      setFailed(true);
    } finally {
      setSending(false);
    }
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    void send();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") onStop?.();
    if (event.key !== "Enter" || event.shiftKey) return;
    event.preventDefault();
    void send();
  }

  return (
    <div className="grid gap-2">
      <form className="surface-raised grid gap-2 rounded-2xl p-3" onSubmit={submit}>
        <ScrollArea tabIndex={-1} className="max-h-[35dvh]">
          <textarea
            ref={textareaRef}
            autoFocus={autoFocus}
            aria-label="Message"
            className="block field-sizing-content min-h-12 w-full resize-none overflow-hidden bg-transparent px-1 chat-text outline-none placeholder:text-muted"
            placeholder={placeholder}
            value={text}
            onChange={(event) => setText(event.currentTarget.value)}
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
      {failed && (
        <p role="alert" className="text-xs text-danger">
          Couldn’t send your message. Try again.
        </p>
      )}
    </div>
  );
}
