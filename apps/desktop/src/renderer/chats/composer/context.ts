import type { MarkdownEditorHandle } from "@jaquelene/markdown/editor";
import { createContext, type RefObject, use } from "react";
import type { Store } from "#renderer/store.ts";

interface ComposerContextValue {
  editor: RefObject<MarkdownEditorHandle | null>;
  draft: Store<string>;
  keepTyping: (action: () => void) => void;
  submit: () => void;
}

export const ComposerContext = createContext<ComposerContextValue | null>(null);

export function useComposer() {
  const composer = use(ComposerContext);
  if (!composer) throw new Error("Composer parts must be rendered inside Composer.Root");
  return composer;
}
