import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { insertNewlineContinueMarkup, markdown } from "@codemirror/lang-markdown";
import { syntaxHighlighting } from "@codemirror/language";
import { EditorState, Prec, Text, Transaction } from "@codemirror/state";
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
import type { RenderLink } from "#markdown/custom-link.tsx";
import {
  type Embed,
  type EmbedFiles,
  type EmbedHost,
  embeds,
} from "#markdown/editor/embeds/index.ts";
import { formattingKeymap } from "#markdown/editor/formatting.ts";
import { hangingIndents } from "#markdown/editor/hanging-indents.ts";
import { type FollowLink, type LinkChip, linkChips } from "#markdown/editor/link-chips.ts";
import { linkDecorations, unstyledLinkMarks } from "#markdown/editor/link-decorations.ts";
import { linkOpening } from "#markdown/editor/link-opening.ts";
import { pendingInserts } from "#markdown/editor/pending-inserts.ts";
import {
  type Top,
  topChange,
  topEdge,
  type TopExit,
  type TopHandle,
  topHandle,
} from "#markdown/editor/top-edge.ts";
import { type Trigger, triggers } from "#markdown/editor/triggers.ts";
import { type MarkdownLink, markdownSyntax } from "#markdown/syntax.ts";

export { type Embed, embedControls, embedOpener } from "#markdown/editor/embeds/index.ts";
export {
  type Insertion,
  insertEmbeds,
  insertLink,
  insertMarkup,
} from "#markdown/editor/insertions.ts";
export type { TopExit, TopHandle } from "#markdown/editor/top-edge.ts";
export type { Trigger, TriggerKey } from "#markdown/editor/triggers.ts";

const highlighter = tagHighlighter([
  { tag: [tags.processingInstruction, tags.contentSeparator], class: "md-mark" },
  { tag: tags.heading, class: "md-heading" },
  { tag: tags.strong, class: "md-strong" },
  { tag: tags.emphasis, class: "md-emphasis" },
  { tag: tags.strikethrough, class: "md-strikethrough" },
  { tag: tags.monospace, class: "md-code" },
  { tag: tags.quote, class: "md-quote" },
]);

const writing = [
  history(),
  pendingInserts,
  linkOpening,
  keymap.of([...formattingKeymap, ...defaultKeymap, ...historyKeymap]),
  markdown({ extensions: [markdownSyntax, unstyledLinkMarks], completeHTMLTags: false }),
  syntaxHighlighting(highlighter),
  linkDecorations,
  EditorView.lineWrapping,
];

const variants = {
  document: hangingIndents,
  message: Prec.high(keymap.of([{ key: "Shift-Enter", run: insertNewlineContinueMarkup }])),
};

function submitOnEnter(submit: () => void) {
  function handleKey(_view: EditorView, event: KeyboardEvent) {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing) return false;
    if (!event.repeat) submit();
    return true;
  }

  return Prec.high(keymap.of([{ any: handleKey }]));
}

function toDocument(text: string) {
  return Text.of(text.split(/\r\n?|\n/));
}

function changedSpan(current: string, next: string) {
  let from = 0;
  while (from < current.length && current[from] === next[from]) from++;
  const maxSuffix = Math.min(current.length, next.length) - from;
  let suffix = 0;
  while (
    suffix < maxSuffix &&
    current[current.length - 1 - suffix] === next[next.length - 1 - suffix]
  ) {
    suffix++;
  }
  return { from, to: current.length - suffix, insert: next.slice(from, next.length - suffix) };
}

export interface MarkdownEditorHandle {
  getElement: () => HTMLElement | null;
  focus: () => void;
  setText: (text: string) => void;
  receive: (text: string, top?: string) => void;
  top: TopHandle;
}

export interface EmbedRenderer {
  recognizes: (url: string) => boolean;
  render: (embed: Embed) => ReactNode;
  fromFiles: EmbedFiles;
}

interface Props {
  ref?: Ref<MarkdownEditorHandle>;
  defaultValue: string;
  label: string;
  variant: keyof typeof variants;
  placeholder?: string;
  autoFocus?: boolean;
  className?: string;
  triggerMenus?: Readonly<Record<string, ComponentType<{ trigger: Trigger }>>>;
  renderLink?: RenderLink;
  onFollowLink?: FollowLink;
  embedRenderer?: EmbedRenderer;
  onChange: (text: string) => void;
  onSubmit?: () => void;
  top?: Top;
}

export function MarkdownEditor({
  ref,
  defaultValue,
  label,
  variant,
  placeholder,
  autoFocus,
  className,
  triggerMenus = {},
  renderLink,
  onFollowLink,
  embedRenderer,
  onChange,
  onSubmit,
  top,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorView>(null);
  const lastState = useRef<EditorState>(null);
  const [chips, setChips] = useState<readonly LinkChip[]>([]);
  const [embedHosts, setEmbedHosts] = useState<readonly EmbedHost[]>([]);
  const [trigger, setTrigger] = useState<Trigger>();
  const TriggerMenu = trigger && triggerMenus[trigger.opener];
  const handleChange = useEffectEvent(onChange);
  const handleSubmit = useEffectEvent(() => onSubmit?.());
  const handleTopChange = useEffectEvent((value: string) => top?.onChange(value));
  const handleTopExit = useEffectEvent((at: TopExit) => top?.onExit(at));
  const isChip = useEffectEvent((link: MarkdownLink) => Boolean(renderLink?.(link)));
  const followLink = useEffectEvent<FollowLink>((link, element) => onFollowLink?.(link, element));
  const isEmbed = useEffectEvent((url: string) => Boolean(embedRenderer?.recognizes(url)));
  const embedFiles = useEffectEvent<EmbedFiles>(
    (files) => embedRenderer?.fromFiles(files) ?? Promise.resolve([]),
  );

  const createView = useEffectEvent((parent: HTMLElement) => {
    const doc = toDocument(defaultValue);
    const state =
      lastState.current ??
      EditorState.create({
        doc,
        selection: { anchor: variant === "message" ? doc.length : 0 },
        extensions: [
          triggers(Object.keys(triggerMenus), setTrigger),
          linkChips({
            isChip: (link) => isChip(link),
            follow: (link, element) => followLink(link, element),
            onMount: (chip) => setChips((current) => [...current, chip]),
            onUnmount: (element) =>
              setChips((current) => current.filter((chip) => chip.element !== element)),
          }),
          embedRenderer
            ? embeds({
                recognizes: (url) => isEmbed(url),
                fromFiles: (files) => embedFiles(files),
                onMount: (embedHost) => setEmbedHosts((current) => [...current, embedHost]),
                onUnmount: (element) =>
                  setEmbedHosts((current) => current.filter((other) => other.element !== element)),
              })
            : [],
          onSubmit ? submitOnEnter(() => handleSubmit()) : [],
          top
            ? topEdge({
                defaultValue: top.defaultValue,
                onChange: (value) => handleTopChange(value),
                onExit: (at) => handleTopExit(at),
              })
            : [],
          variants[variant],
          writing,
          placeholder ? showPlaceholder(placeholder) : [],
          EditorView.contentAttributes.of({ "aria-label": label, spellcheck: "true" }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) handleChange(update.state.doc.toString());
          }),
        ],
      });
    const view = new EditorView({ parent, state });
    if (autoFocus) {
      view.focus();
      view.dispatch({ scrollIntoView: true });
    }
    return view;
  });

  useEffect(() => {
    if (!host.current) return;
    const view = createView(host.current);
    editor.current = view;
    return () => {
      lastState.current = view.state;
      editor.current = null;
      view.destroy();
    };
  }, []);

  function setText(text: string) {
    const view = editor.current;
    if (!view || text === view.state.doc.toString()) return;
    const doc = toDocument(text);
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: doc },
      selection: { anchor: doc.length },
      scrollIntoView: true,
    });
  }

  function receive(text: string, top?: string) {
    const view = editor.current;
    if (!view) return;
    const current = view.state.doc.toString();
    const next = toDocument(text).toString();
    const effects = top === undefined ? [] : topChange(view.state, top);
    if (current === next && effects.length === 0) return;
    view.dispatch({
      changes: changedSpan(current, next),
      effects,
      annotations: Transaction.addToHistory.of(false),
    });
  }

  useImperativeHandle(
    ref,
    () => ({
      getElement: () => editor.current?.contentDOM ?? null,
      focus: () => editor.current?.focus(),
      setText,
      receive,
      top: topHandle(() => editor.current),
    }),
    [],
  );

  return (
    <>
      <div ref={host} className={cn("markdown-editor", className)} data-variant={variant} />
      {chips.map(({ key, link, element }) => createPortal(renderLink?.(link), element, key))}
      {embedHosts.map(({ key, embed, element }) =>
        createPortal(embedRenderer?.render(embed), element, key),
      )}
      {TriggerMenu && createPortal(<TriggerMenu trigger={trigger} />, trigger.host)}
    </>
  );
}
