import ArrowUp02Icon from "@hugeicons-pro/core-stroke-rounded/ArrowUp02Icon";
import StopIcon from "@hugeicons-pro/core-stroke-rounded/StopIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { type Ref, useImperativeHandle, useRef, useState } from "react";
import type { ModelChoice } from "#bridge/providers.ts";
import { ComposerBox } from "#renderer/chats/composer-box.tsx";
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
      <ComposerBox
        ref={textarea}
        autoFocus={autoFocus}
        label="Message"
        placeholder={placeholder}
        text={text}
        onTextChange={setText}
        onSubmit={() => void send()}
      >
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
      </ComposerBox>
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
