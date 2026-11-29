import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { markdown } from "@codemirror/lang-markdown";
import { syntaxHighlighting } from "@codemirror/language";
import { EditorView, keymap, placeholder as showPlaceholder } from "@codemirror/view";
import { tagHighlighter, tags } from "@lezer/highlight";
import { cn } from "cn";
import { useEffect, useEffectEvent, useRef } from "react";
import { formattingKeymap } from "#markdown/editor/formatting.ts";
import { markdownSyntax } from "#markdown/syntax.ts";

const highlighter = tagHighlighter([
  { tag: [tags.processingInstruction, tags.contentSeparator], class: "text-muted" },
  { tag: [tags.heading, tags.strong], class: "font-semibold" },
  { tag: tags.emphasis, class: "italic" },
  { tag: tags.strikethrough, class: "line-through" },
  { tag: [tags.link, tags.url], class: "underline" },
  { tag: tags.monospace, class: "font-mono" },
]);

const writing = [
  history(),
  keymap.of([...formattingKeymap, ...defaultKeymap, ...historyKeymap]),
  markdown({ extensions: markdownSyntax, completeHTMLTags: false }),
  syntaxHighlighting(highlighter),
  EditorView.lineWrapping,
];

interface Props {
  defaultValue: string;
  label: string;
  placeholder: string;
  className?: string;
  onChange: (text: string) => void;
}

export function MarkdownEditor({ defaultValue, label, placeholder, className, onChange }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const handleChange = useEffectEvent(onChange);

  const createView = useEffectEvent(
    (parent: HTMLElement) =>
      new EditorView({
        parent,
        doc: defaultValue,
        extensions: [
          writing,
          showPlaceholder(placeholder),
          EditorView.contentAttributes.of({ "aria-label": label, spellcheck: "true" }),
          EditorView.updateListener.of(({ docChanged, state }) => {
            if (docChanged) handleChange(state.doc.toString());
          }),
        ],
      }),
  );

  useEffect(() => {
    if (!host.current) return;
    const view = createView(host.current);
    return () => view.destroy();
  }, []);

  return <div ref={host} className={cn("markdown-editor", className)} />;
}
