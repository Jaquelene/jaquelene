import ArrowUp02Icon from "@hugeicons-pro/core-stroke-rounded/ArrowUp02Icon";
import StopIcon from "@hugeicons-pro/core-stroke-rounded/StopIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { enterShortcut, escapeShortcut } from "@jaquelene/ui/keyboard";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { createContext, type ReactNode, type Ref, use, useState } from "react";
import type { ModelChoice } from "#bridge/providers.ts";
import { useComposer } from "#renderer/chats/composer/context.ts";
import { Composer, type ComposerHandle } from "#renderer/chats/composer/index.ts";
import { returnToDraft } from "#renderer/chats/drafts.ts";
import { useStop } from "#renderer/chats/use-stop.ts";
import type { ModelSelection } from "#renderer/models/model-choice.ts";
import { ModelPicker as Picker } from "#renderer/models/model-picker.tsx";
import { type Store, useStore } from "#renderer/store.ts";

interface MessageComposerContextValue {
  modelSelection: ModelSelection;
  canSend: boolean;
  stop: (() => void) | undefined;
  stopStatus: ReturnType<typeof useStop>["status"];
  sendFailed: boolean;
}

const MessageComposerContext = createContext<MessageComposerContextValue | null>(null);

function useMessageComposer() {
  const composer = use(MessageComposerContext);
  if (!composer) {
    throw new Error("MessageComposer parts must be rendered inside MessageComposer.Root");
  }
  return composer;
}

interface RootProps {
  ref?: Ref<ComposerHandle>;
  draft: Store<string>;
  modelSelection: ModelSelection;
  onSend?: (message: { text: string; choice: ModelChoice }) => Promise<unknown>;
  onStop?: () => Promise<unknown>;
  children: ReactNode;
}

export function Root({ ref, draft, modelSelection, onSend, onStop, children }: RootProps) {
  const { selected } = modelSelection;
  const { status: stopStatus, stop } = useStop(onStop);
  const [sending, setSending] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);
  const message = useStore(draft).trim();
  const canSend =
    message !== "" && selected !== undefined && onSend !== undefined && !sending && !onStop;
  const stopReply = onStop && (() => void stop());

  async function send() {
    if (!canSend) return;
    draft.set("");
    setSending(true);
    setSendFailed(false);
    try {
      await onSend({ text: message, choice: selected.choice });
    } catch {
      returnToDraft(draft, message);
      setSendFailed(true);
    } finally {
      setSending(false);
    }
  }

  return (
    <MessageComposerContext
      value={{ modelSelection, canSend, stop: stopReply, stopStatus, sendFailed }}
    >
      <Composer.Root ref={ref} draft={draft} onSubmit={() => void send()} onEscape={stopReply}>
        {children}
      </Composer.Root>
    </MessageComposerContext>
  );
}

export function Editor({ autoFocus }: { autoFocus?: boolean }) {
  return <Composer.Editor autoFocus={autoFocus} label="Message" placeholder="Write a message…" />;
}

export function ModelPicker() {
  const { modelSelection } = useMessageComposer();
  const { editor } = useComposer();

  return (
    <Picker
      modelSelection={modelSelection}
      getFinalFocus={() => editor.current?.getElement() ?? null}
    />
  );
}

export function Send() {
  const { canSend, stop, stopStatus } = useMessageComposer();
  const { editor } = useComposer();
  const isStopping = stopStatus === "stopping";

  if (!stop) {
    return (
      <TooltipButton type="submit" label="Send" shortcut={enterShortcut} disabled={!canSend}>
        <HugeiconsIcon icon={ArrowUp02Icon} />
      </TooltipButton>
    );
  }

  return (
    <TooltipButton
      label={isStopping ? "Stopping…" : "Stop"}
      shortcut={escapeShortcut}
      disabled={isStopping}
      className="bg-danger/15 text-danger engaged:text-danger"
      onClick={() => {
        editor.current?.focus();
        stop();
      }}
    >
      <HugeiconsIcon icon={StopIcon} className="fill-current" />
    </TooltipButton>
  );
}

export function Errors() {
  const { sendFailed, stopStatus } = useMessageComposer();

  return (
    <>
      {sendFailed && <ErrorMessage>Couldn’t send your message. Try again.</ErrorMessage>}
      {stopStatus === "failed" && <ErrorMessage>Couldn’t stop the reply. Try again.</ErrorMessage>}
    </>
  );
}

function ErrorMessage({ children }: { children: string }) {
  return (
    <p role="alert" className="mt-2 px-chat-gutter text-danger">
      {children}
    </p>
  );
}
