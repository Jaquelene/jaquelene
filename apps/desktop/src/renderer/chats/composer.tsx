import ArrowUp02Icon from "@hugeicons-pro/core-stroke-rounded/ArrowUp02Icon";
import StopIcon from "@hugeicons-pro/core-stroke-rounded/StopIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { MarkdownEditorHandle } from "@jaquelene/markdown/editor";
import { enterShortcut, escapeShortcut } from "@jaquelene/ui/keyboard";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { type ReactNode, type Ref, useImperativeHandle, useRef, useState } from "react";
import type { ModelChoice } from "#bridge/providers.ts";
import { ComposerBox } from "#renderer/chats/composer-box.tsx";
import { returnToDraft } from "#renderer/chats/drafts.ts";
import { useStop } from "#renderer/chats/use-stop.ts";
import type { ModelSelection } from "#renderer/models/model-choice.ts";
import { ModelPicker } from "#renderer/models/model-picker.tsx";
import { type Store, useStore } from "#renderer/store.ts";
import { useShortcut } from "#renderer/use-shortcut.ts";

export interface ComposerHandle {
  focus: () => void;
}

export interface ComposerProps {
  ref?: Ref<ComposerHandle>;
  draft: Store<string>;
  modelSelection: ModelSelection;
  autoFocus?: boolean;
  tray?: ReactNode;
  onSend?: (message: { text: string; choice: ModelChoice }) => Promise<unknown>;
  onStop?: () => Promise<unknown>;
}

export function Composer({
  ref,
  draft,
  modelSelection,
  autoFocus,
  tray,
  onSend,
  onStop,
}: ComposerProps) {
  const { selected } = modelSelection;
  const editor = useRef<MarkdownEditorHandle>(null);
  const { status: stopStatus, stop } = useStop(onStop);
  const isStopping = stopStatus === "stopping";
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const message = useStore(draft).trim();
  const canSend =
    message !== "" && selected !== undefined && onSend !== undefined && !sending && !onStop;

  useImperativeHandle(ref, () => ({ focus: () => editor.current?.focus() }), []);

  async function send() {
    if (!canSend) return;
    editor.current?.focus();
    draft.set("");
    setSending(true);
    setFailed(false);
    try {
      await onSend({ text: message, choice: selected.choice });
    } catch {
      returnToDraft(draft, message);
      setFailed(true);
    } finally {
      setSending(false);
    }
  }

  function stopAndFocus() {
    editor.current?.focus();
    void stop();
  }

  const escapeScope = useRef<HTMLDivElement>(null);
  useShortcut(
    escapeShortcut,
    () => {
      if (onStop) stopAndFocus();
    },
    { scope: escapeScope },
  );

  return (
    <div ref={escapeScope} className="grid gap-2">
      <ComposerBox
        editor={editor}
        draft={draft}
        autoFocus={autoFocus}
        tray={tray}
        label="Message"
        placeholder="Write a message…"
        onSubmit={() => void send()}
      >
        <ModelPicker
          modelSelection={modelSelection}
          getFinalFocus={() => editor.current?.getElement() ?? null}
        />
        {onStop ? (
          <TooltipButton
            label={isStopping ? "Stopping…" : "Stop"}
            shortcut={escapeShortcut}
            disabled={isStopping}
            className="bg-danger/15 text-danger engaged:text-danger"
            onClick={stopAndFocus}
          >
            <HugeiconsIcon icon={StopIcon} className="fill-current" />
          </TooltipButton>
        ) : (
          <TooltipButton type="submit" label="Send" shortcut={enterShortcut} disabled={!canSend}>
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
    <p role="alert" className="px-chat-gutter text-danger">
      {children}
    </p>
  );
}
