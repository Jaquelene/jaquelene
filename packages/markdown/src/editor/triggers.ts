import { syntaxTree } from "@codemirror/language";
import {
  type EditorState,
  Prec,
  StateEffect,
  StateField,
  type Transaction,
} from "@codemirror/state";
import { EditorView, keymap, showTooltip, type Tooltip, tooltips } from "@codemirror/view";
import type { SyntaxNode } from "@lezer/common";
import type { Insertion } from "#markdown/editor/insertions.ts";
import { insertLater } from "#markdown/editor/pending-inserts.ts";

const triggerKeys = ["ArrowDown", "ArrowUp", "Enter", "Tab"] as const;
export type TriggerKey = (typeof triggerKeys)[number];
type KeyListener = (key: TriggerKey, isRepeat: boolean) => boolean;

export interface Trigger {
  opener: string;
  query: string;
  host: HTMLElement;
  replace: (insertion: Insertion) => void;
  replaceLater: (insertion: Promise<Insertion | undefined>) => void;
  close: () => void;
  listenForKeys: (listener: KeyListener) => () => void;
}

interface TriggerState extends Pick<Trigger, "opener" | "query" | "host"> {
  from: number;
  tooltip: Tooltip;
}

const boundary = /^$|[\s("'“‘*_~]/;
const codeNodes = new Set(["FencedCode", "InlineCode"]);
const completion = "input.complete";

function isInCode(state: EditorState, position: number) {
  const start = syntaxTree(state).resolveInner(Math.min(position, state.doc.length), -1);
  for (let node: SyntaxNode | null = start; node; node = node.parent) {
    if (codeNodes.has(node.name)) return true;
  }
  return false;
}

function createState(opener: string, from: number): TriggerState {
  const host = document.createElement("div");
  host.className = "markdown-editor-trigger";
  return { opener, from, query: "", host, tooltip: { pos: from, create: () => ({ dom: host }) } };
}

function findOpened(openers: readonly string[], { newDoc, newSelection, startState }: Transaction) {
  const { head } = newSelection.main;
  const opener = openers.find(
    (candidate) => newDoc.sliceString(Math.max(0, head - candidate.length), head) === candidate,
  );
  if (opener === undefined) return null;

  const from = head - opener.length;
  const before = newDoc.sliceString(Math.max(0, from - 1), from);
  return boundary.test(before) && !isInCode(startState, from) ? createState(opener, from) : null;
}

function follow(trigger: TriggerState, { changes, newDoc, newSelection }: Transaction) {
  const { opener, from } = trigger;
  const { head } = newSelection.main;
  const queryStart = from + opener.length;
  const isIntact =
    changes.mapPos(from) === from &&
    newDoc.sliceString(from, queryStart) === opener &&
    head >= queryStart &&
    head <= newDoc.lineAt(from).to;
  if (!isIntact) return null;

  const query = newDoc.sliceString(queryStart, head);
  if (/^\s/.test(query)) return null;
  return query === trigger.query ? trigger : { ...trigger, query };
}

export function triggers(
  openers: readonly string[],
  onChange: (trigger: Trigger | undefined) => void,
) {
  const closed = StateEffect.define<null>();
  let keyListener: KeyListener | undefined;

  const field = StateField.define<TriggerState | null>({
    create: () => null,
    update(trigger, transaction) {
      const isClosed = transaction.effects.some((effect) => effect.is(closed));
      if (trigger && !isClosed) return follow(trigger, transaction);
      const isTyping = transaction.isUserEvent("input.type") || transaction.isUserEvent(completion);
      return isTyping ? findOpened(openers, transaction) : null;
    },
    provide: (self) => showTooltip.from(self, (trigger) => trigger?.tooltip ?? null),
  });

  function close(view: EditorView) {
    if (!view.state.field(field)) return false;
    view.dispatch({ effects: closed.of(null) });
    return true;
  }

  function handleKey(view: EditorView, event: KeyboardEvent) {
    if (event.key === "Escape" && close(view)) {
      event.stopPropagation();
      return true;
    }

    const key = triggerKeys.find((candidate) => candidate === event.key);
    const hasModifier = event.metaKey || event.ctrlKey || event.altKey || event.shiftKey;
    if (!key || hasModifier || !view.state.field(field)) return false;
    return keyListener?.(key, event.repeat) ?? false;
  }

  function listenForKeys(listener: KeyListener) {
    keyListener = listener;
    return () => {
      if (keyListener === listener) keyListener = undefined;
    };
  }

  return [
    field,
    tooltips({ parent: document.body }),
    Prec.highest(keymap.of([{ any: handleKey }])),
    EditorView.domEventHandlers({
      blur: (_event, view) => {
        close(view);
      },
    }),
    EditorView.updateListener.of(({ startState, state, view }) => {
      const trigger = state.field(field);
      if (trigger === startState.field(field)) return;
      onChange(
        trigger
          ? {
              opener: trigger.opener,
              query: trigger.query,
              host: trigger.host,
              listenForKeys,
              close: () => close(view),
              replace: (insertion) =>
                view.dispatch(insertion(view.state, trigger.from, view.state.selection.main.head), {
                  effects: closed.of(null),
                  scrollIntoView: true,
                  userEvent: completion,
                }),
              replaceLater: (insertion) => {
                view.dispatch({
                  changes: { from: trigger.from, to: view.state.selection.main.head },
                  effects: closed.of(null),
                  userEvent: "delete",
                });
                insertLater(view, insertion);
              },
            }
          : undefined,
      );
    }),
  ];
}
