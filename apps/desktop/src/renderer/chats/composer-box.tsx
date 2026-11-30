import { ScrollArea } from "@jaquelene/ui/scroll-area";
import type { KeyboardEvent, ReactNode, Ref, SubmitEvent } from "react";

interface Props {
  ref: Ref<HTMLTextAreaElement>;
  label: string;
  placeholder?: string;
  autoFocus?: boolean;
  text: string;
  onTextChange: (text: string) => void;
  onSubmit: () => void;
  children: ReactNode;
}

export function ComposerBox({
  ref,
  label,
  placeholder,
  autoFocus,
  text,
  onTextChange,
  onSubmit,
  children,
}: Props) {
  function submit(event: SubmitEvent) {
    event.preventDefault();
    onSubmit();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing || event.key !== "Enter" || event.shiftKey) return;
    event.preventDefault();
    if (!event.repeat) onSubmit();
  }

  return (
    <form className="surface-raised grid gap-2 rounded-2xl p-3" onSubmit={submit}>
      <ScrollArea tabIndex={-1} className="max-h-[35dvh]">
        <textarea
          ref={ref}
          autoFocus={autoFocus}
          aria-label={label}
          className="block field-sizing-content min-h-12 w-full resize-none overflow-hidden bg-transparent px-1 chat-text outline-none placeholder:text-muted"
          placeholder={placeholder}
          value={text}
          onChange={(event) => onTextChange(event.currentTarget.value)}
          onKeyDown={handleKeyDown}
        />
      </ScrollArea>
      <div className="flex items-center justify-end gap-1">{children}</div>
    </form>
  );
}
