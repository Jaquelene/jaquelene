import ArrowUp02Icon from "@hugeicons-pro/core-stroke-rounded/ArrowUp02Icon";
import StopIcon from "@hugeicons-pro/core-stroke-rounded/StopIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { Link } from "@tanstack/react-router";
import { type KeyboardEvent, type SubmitEvent, useState } from "react";
import type { ModelsState } from "#bridge/models.ts";
import { ModelPicker } from "#renderer/models/model-picker.tsx";
import { useModelChoice } from "#renderer/models/use-model-choice.ts";

interface Props {
  placeholder: string;
  chatModelId?: string;
  onSend: (message: { text: string; model: string }) => Promise<unknown>;
  onStop?: (() => void) | undefined;
}

export function Composer({ placeholder, chatModelId, onSend, onStop }: Props) {
  const { state, model, choose } = useModelChoice(chatModelId);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const message = text.trim();
  const canSend = message !== "" && model !== undefined && !sending && !onStop;

  async function send() {
    if (!canSend) return;
    setText("");
    setSending(true);
    setFailed(false);
    try {
      await onSend({ text: message, model: model.id });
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
    <div className="mx-auto grid w-full max-w-2xl gap-2 px-6 pb-6">
      <form
        className="grid gap-2 rounded-2xl border border-edge bg-raised p-3 shadow-xs"
        onSubmit={submit}
      >
        <textarea
          autoFocus
          aria-label="Message"
          className="field-sizing-content max-h-[35dvh] min-h-12 resize-none bg-transparent px-1 text-base outline-none placeholder:text-muted"
          placeholder={placeholder}
          value={text}
          onChange={(event) => setText(event.currentTarget.value)}
          onKeyDown={handleKeyDown}
        />
        <div className="flex items-center justify-end gap-1">
          {state?._tag === "Ready" ? (
            <ModelPicker models={state.models} model={model} onChoose={choose} />
          ) : (
            <ModelsStatus state={state} />
          )}
          <Tooltip.Root>
            <Tooltip.Trigger
              render={
                onStop ? (
                  <IconButton key="stop" type="button" aria-label="Stop" onClick={onStop} />
                ) : (
                  <IconButton key="send" type="submit" aria-label="Send" disabled={!canSend} />
                )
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

function ModelsStatus({ state }: { state: ModelsState | undefined }) {
  if (!state || state._tag === "Loading" || state._tag === "Ready") {
    return <span className="px-2.5 text-xs text-muted">Loading models…</span>;
  }
  return (
    <Link className="px-2.5 text-xs text-muted underline" to="/settings/providers">
      {state._tag === "Disconnected" ? "Connect OpenRouter to chat" : "Couldn’t load models"}
    </Link>
  );
}
