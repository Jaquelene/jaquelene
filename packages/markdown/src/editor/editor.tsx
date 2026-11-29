import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { markdown } from "@codemirror/lang-markdown";
import { syntaxHighlighting } from "@codemirror/language";
import { Text } from "@codemirror/state";
import { EditorView, keymap, placeholder as showPlaceholder } from "@codemirror/view";
import { tagHighlighter, tags } from "@lezer/highlight";
import { cn } from "cn";
import { type Ref, useEffect, useEffectEvent, useImperativeHandle, useRef } from "react";
import { formattingKeymap } from "#markdown/editor/formatting.ts";
import { hangingIndents } from "#markdown/editor/hanging-indents.ts";
import { markdownSyntax } from "#markdown/syntax.ts";

const highlighter = tagHighlighter([
  { tag: [tags.processingInstruction, tags.contentSeparator], class: "md-mark" },
  { tag: tags.heading, class: "md-heading" },
  { tag: tags.strong, class: "md-strong" },
  { tag: tags.emphasis, class: "md-emphasis" },
  { tag: tags.strikethrough, class: "md-strikethrough" },
  { tag: tags.link, class: "md-link" },
  { tag: tags.url, class: "md-url" },
  { tag: tags.monospace, class: "md-code" },
  { tag: tags.quote, class: "md-quote" },
]);

const scrollFade = 32;

const writing = [
  history(),
  keymap.of([...formattingKeymap, ...defaultKeymap, ...historyKeymap]),
  markdown({ extensions: markdownSyntax, completeHTMLTags: false }),
  syntaxHighlighting(highlighter),
  hangingIndents,
  EditorView.lineWrapping,
  EditorView.cursorScrollMargin.of(scrollFade),
];

export interface MarkdownEditorHandle {
  focus: () => void;
}

interface Props {
  ref?: Ref<MarkdownEditorHandle>;
  defaultValue: string;
  label: string;
  placeholder: string;
  className?: string;
  autoFocus?: boolean;
  onChange: (text: string) => void;
}

export function MarkdownEditor({
  ref,
  defaultValue,
  label,
  placeholder,
  className,
  autoFocus = false,
  onChange,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorView>(null);
  const handleChange = useEffectEvent(onChange);

  const createView = useEffectEvent((parent: HTMLElement) => {
    const doc = Text.of(defaultValue.split(/\r\n?|\n/));
    const view = new EditorView({
      parent,
      doc,
      ...(autoFocus && {
        selection: { anchor: doc.length },
        scrollTo: EditorView.scrollIntoView(doc.length, { yMargin: scrollFade }),
      }),
      extensions: [
        writing,
        showPlaceholder(placeholder),
        EditorView.contentAttributes.of({ "aria-label": label, spellcheck: "true" }),
        EditorView.updateListener.of(({ docChanged, state }) => {
          if (docChanged) handleChange(state.doc.toString());
        }),
      ],
    });
    if (autoFocus) view.focus();
    return view;
  });

  useEffect(() => {
    if (!host.current) return;
    const view = createView(host.current);
    editor.current = view;
    return () => view.destroy();
  }, []);

  useImperativeHandle(ref, () => ({ focus: () => editor.current?.focus() }), []);

  return <div ref={host} className={cn("markdown-editor", className)} />;
}
