import ArrowUp02Icon from "@hugeicons-pro/core-stroke-rounded/ArrowUp02Icon";
import StopIcon from "@hugeicons-pro/core-stroke-rounded/StopIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import {
  type KeyboardEvent,
  type Ref,
  type SubmitEvent,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import type { ModelChoice } from "#bridge/providers.ts";
import { useStop } from "#renderer/chats/use-stop.ts";
import type { ModelSelection } from "#renderer/models/model-choice.ts";
import { ModelPicker } from "#renderer/models/model-picker.tsx";
import { useWindowKeyDown } from "#renderer/use-window-key-down.ts";

export interface ComposerHandle {
  focus: () => void;
}

export interface ComposerProps {
  ref?: Ref<ComposerHandle>;
  modelSelection: ModelSelection;
  placeholder?: string;
  autoFocus?: boolean;
  onSend?: (message: { text: string; choice: ModelChoice }) => Promise<unknown>;
  onStop?: () => Promise<unknown>;
}

export function Composer({
  ref,
  modelSelection,
  placeholder = "Reply…",
  autoFocus,
  onSend,
  onStop,
}: ComposerProps) {
  const { selected } = modelSelection;
  const textarea = useRef<HTMLTextAreaElement>(null);
  const { status: stopStatus, stop } = useStop(onStop);
  const isStopping = stopStatus === "stopping";
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const message = text.trim();
  const canSend =
    message !== "" && selected !== undefined && onSend !== undefined && !sending && !onStop;

  useImperativeHandle(ref, () => ({ focus: () => textarea.current?.focus() }), []);

  async function send() {
    if (!canSend) return;
    textarea.current?.focus();
    setText("");
    setSending(true);
    setFailed(false);
    try {
      await onSend({ text: message, choice: selected.choice });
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
    if (event.nativeEvent.isComposing || event.key !== "Enter" || event.shiftKey) return;
    event.preventDefault();
    void send();
  }

  function stopAndFocus() {
    textarea.current?.focus();
    void stop();
  }

  useWindowKeyDown((event) => {
    if (!onStop || event.key !== "Escape" || event.isComposing || event.repeat) return;
    stopAndFocus();
  });

  return (
    <div className="grid gap-2">
      <form className="surface-raised grid gap-2 rounded-2xl p-3" onSubmit={submit}>
        <ScrollArea tabIndex={-1} className="max-h-[35dvh]">
          <textarea
            ref={textarea}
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
          <ModelPicker modelSelection={modelSelection} finalFocus={textarea} />
          {onStop ? (
            <TooltipButton
              label={isStopping ? "Stopping…" : "Stop"}
              shortcut="Esc"
              disabled={isStopping}
              className="bg-danger/15 text-danger engaged:text-danger"
              onClick={stopAndFocus}
            >
              <HugeiconsIcon icon={StopIcon} className="fill-current" />
            </TooltipButton>
          ) : (
            <TooltipButton type="submit" label="Send" shortcut="↵" disabled={!canSend}>
              <HugeiconsIcon icon={ArrowUp02Icon} />
            </TooltipButton>
          )}
        </div>
      </form>
      {failed && <ComposerError>Couldn’t send your message. Try again.</ComposerError>}
      {stopStatus === "failed" && (
        <ComposerError>Couldn’t stop the reply. Try again.</ComposerError>
      )}
    </div>
  );
}

function ComposerError({ children }: { children: string }) {
  return (
    <p role="alert" className="text-danger">
      {children}
    </p>
  );
}
