import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { markdown } from "@codemirror/lang-markdown";
import { syntaxHighlighting } from "@codemirror/language";
import { EditorView, keymap, placeholder as showPlaceholder } from "@codemirror/view";
import { tagHighlighter, tags } from "@lezer/highlight";
import { cn } from "cn";
import {
  type ComponentType,
  type ReactNode,
  type Ref,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { formattingKeymap } from "#markdown/editor/formatting.ts";
import { hangingIndents } from "#markdown/editor/hanging-indents.ts";
import { type EditorLink, type LinkChip, linkChips } from "#markdown/editor/link-chips.ts";
import { type Trigger, triggers } from "#markdown/editor/triggers.ts";
import { markdownSyntax } from "#markdown/syntax.ts";

export { type Insertion, insertLink, insertMarkup } from "#markdown/editor/insertions.ts";
export type { EditorLink } from "#markdown/editor/link-chips.ts";
export type { Trigger, TriggerKey } from "#markdown/editor/triggers.ts";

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

const writing = [
  history(),
  keymap.of([...formattingKeymap, ...defaultKeymap, ...historyKeymap]),
  markdown({ extensions: markdownSyntax, completeHTMLTags: false }),
  syntaxHighlighting(highlighter),
  hangingIndents,
  EditorView.lineWrapping,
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
  triggerMenus?: Readonly<Record<string, ComponentType<{ trigger: Trigger }>>>;
  renderLink?: (link: EditorLink) => ReactNode;
  onChange: (text: string) => void;
}

export function MarkdownEditor({
  ref,
  defaultValue,
  label,
  placeholder,
  className,
  triggerMenus = {},
  renderLink,
  onChange,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorView>(null);
  const [chips, setChips] = useState<readonly LinkChip[]>([]);
  const [trigger, setTrigger] = useState<Trigger>();
  const TriggerMenu = trigger && triggerMenus[trigger.opener];
  const handleChange = useEffectEvent(onChange);
  const isChip = useEffectEvent((link: EditorLink) => Boolean(renderLink?.(link)));

  const createView = useEffectEvent(
    (parent: HTMLElement) =>
      new EditorView({
        parent,
        doc: defaultValue,
        extensions: [
          triggers(Object.keys(triggerMenus), setTrigger),
          linkChips({
            isChip: (link) => isChip(link),
            onMount: (chip) => setChips((current) => [...current, chip]),
            onUnmount: (element) =>
              setChips((current) => current.filter((chip) => chip.element !== element)),
          }),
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
    editor.current = view;
    return () => view.destroy();
  }, []);

  useImperativeHandle(ref, () => ({ focus: () => editor.current?.focus() }), []);

  return (
    <>
      <div ref={host} className={cn("markdown-editor", className)} />
      {chips.map(({ key, link, element }) => createPortal(renderLink?.(link), element, key))}
      {TriggerMenu && createPortal(<TriggerMenu trigger={trigger} />, trigger.host)}
    </>
  );
}
