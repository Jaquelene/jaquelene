import { EditorState, Prec, Text, Transaction, type TransactionSpec } from "@codemirror/state";
import { type Command, EditorView, keymap } from "@codemirror/view";
import { caretOf } from "#markdown/editor/caret.ts";
import {
  caretBlock,
  embedAround,
  type EmbedLine,
  type EmbedsField,
} from "#markdown/editor/embeds/lines.ts";
import type { ActionsOf } from "#markdown/editor/embeds/widget.ts";
import { formatEmbed } from "#markdown/editor/insertions.ts";

type Direction = -1 | 1;

const compositionKey = 229;
const inPlace = ["input.type.compose", "input.indent", "input.copyline"];
const lineBreak = Text.of(["", ""]);

function bind(keys: readonly string[], run: Command) {
  return keys.map((key) => ({ key, run }));
}

function isPlainPress({ button, altKey, ctrlKey, metaKey, shiftKey }: MouseEvent) {
  return button === 0 && !altKey && !ctrlKey && !metaKey && !shiftKey;
}

function moveTo(view: EditorView, anchor: number) {
  view.dispatch({ selection: { anchor }, scrollIntoView: true });
  return true;
}

function openLine(view: EditorView, { from, to }: EmbedLine, direction: Direction) {
  const at = direction < 0 ? from : to;
  view.dispatch({
    changes: { from: at, insert: lineBreak },
    selection: { anchor: direction < 0 ? at : at + lineBreak.length },
    scrollIntoView: true,
  });
  return true;
}

function removeEmbed(view: EditorView, { from, to }: EmbedLine) {
  const isLast = to === view.state.doc.length;
  const start = isLast ? Math.max(0, from - 1) : from;
  view.dispatch({
    changes: { from: start, to: isLast ? to : to + 1 },
    selection: { anchor: start },
    scrollIntoView: true,
    userEvent: "delete",
  });
  view.focus();
  return true;
}

export function embedActions(field: EmbedsField): ActionsOf {
  return (view, element) => {
    function withLine<Args extends unknown[]>(run: (line: EmbedLine, ...args: Args) => void) {
      return (...args: Args) => {
        const line = embedAround(view.state.field(field).lines, view.posAtDOM(element));
        if (line && view.state.facet(EditorView.editable)) run(line, ...args);
      };
    }

    return {
      select: withLine(({ from }) => view.dispatch({ selection: { anchor: from } })),
      remove: withLine((line) => removeEmbed(view, line)),
      editText: withLine(({ label }) => {
        view.dispatch({ selection: { anchor: label.from, head: label.to }, scrollIntoView: true });
        view.focus();
      }),
      replace: withLine(({ image }, link) => {
        view.dispatch({ changes: { ...image, insert: formatEmbed(link) }, userEvent: "input" });
        view.focus();
      }),
    };
  };
}

function addsText(transaction: Transaction) {
  return (
    transaction.isUserEvent("move.drop") ||
    (transaction.isUserEvent("input") && !inPlace.some((event) => transaction.isUserEvent(event)))
  );
}

interface Change {
  from: number;
  to: number;
  insert: Text;
  insertedAt: number;
}

function changesIn({ changes }: Transaction) {
  const found: Change[] = [];
  changes.iterChanges((from, to, insertedAt, _end, insert) =>
    found.push({ from, to, insert, insertedAt }),
  );
  return found;
}

function withOwnLine(text: Text) {
  if (text.lines > 1 && text.line(1).length === 0) return { insert: text, lead: 0 };
  const endsLine = text.lines > 1 && text.line(text.lines).length === 0;
  const body = endsLine ? text.slice(0, text.length - lineBreak.length) : text;
  return { insert: lineBreak.append(body), lead: lineBreak.length };
}

export function embedEditing(field: EmbedsField) {
  function insertBelow(transaction: Transaction): Transaction | TransactionSpec {
    if (!addsText(transaction)) return transaction;
    const { newSelection, startState } = transaction;
    const { blocks } = startState.field(field);
    const changes = changesIn(transaction);
    const added = changes.find(({ from, to }) => from === to && embedAround(blocks, from));
    const block = added && embedAround(blocks, added.from);
    if (!block) return transaction;
    const { insert, lead } = withOwnLine(added.insert);
    const caret = Math.min(newSelection.main.head - added.insertedAt + lead, insert.length);
    const redirected = startState.changes(
      changes.map((change) => (change === added ? { from: block.to, insert } : change)),
    );
    return {
      changes: redirected,
      selection: { anchor: redirected.mapPos(block.to, 1) - insert.length + caret },
      scrollIntoView: true,
      userEvent: transaction.annotation(Transaction.userEvent) ?? "input",
    };
  }

  function erase(direction: Direction): Command {
    return (view) => {
      const { state } = view;
      const block = caretBlock(state, field);
      if (block) return removeEmbed(view, block);
      const caret = caretOf(state);
      if (caret === undefined) return false;
      const line = state.doc.lineAt(caret);
      const edge = direction < 0 ? line.from : line.to;
      if (line.length === 0 || caret !== edge) return false;
      const adjacent = embedAround(state.field(field).blocks, edge + direction);
      return adjacent ? moveTo(view, adjacent.from) : false;
    };
  }

  function leave(direction: Direction): Command {
    return (view) => {
      const block = caretBlock(view.state, field);
      if (!block) return false;
      const beyond = direction < 0 ? block.from - 1 : block.to + 1;
      const isOutside = beyond < 0 || beyond > view.state.doc.length;
      return isOutside ? openLine(view, block, direction) : moveTo(view, beyond);
    };
  }

  function step(direction: Direction): Command {
    return (view) => {
      const { state } = view;
      const caret = caretOf(state);
      if (caret === undefined) return false;
      if (caretBlock(state, field)) return leave(direction)(view);
      const line = state.doc.lineAt(caret);
      const beyond = direction < 0 ? line.from - 1 : line.to + 1;
      const adjacent = embedAround(state.field(field).blocks, beyond);
      if (!adjacent) return false;
      const { head } = view.moveVertically(state.selection.main, direction > 0);
      return state.doc.lineAt(head).from !== line.from && moveTo(view, adjacent.from);
    };
  }

  return [
    Prec.high(
      keymap.of([
        ...bind(
          ["Backspace", "Shift-Backspace", "Mod-Backspace", "Alt-Backspace", "Ctrl-h"],
          erase(-1),
        ),
        ...bind(["Delete", "Mod-Delete", "Alt-Delete", "Ctrl-d", "Ctrl-k"], erase(1)),
        ...bind(["ArrowLeft", "Ctrl-b"], leave(-1)),
        ...bind(["ArrowRight", "Ctrl-f"], leave(1)),
        ...bind(["ArrowUp", "Ctrl-p"], step(-1)),
        ...bind(["ArrowDown", "Ctrl-n"], step(1)),
        ...bind(["Ctrl-t"], ({ state }) => caretBlock(state, field) !== undefined),
      ]),
    ),
    EditorState.transactionFilter.of(insertBelow),
    EditorView.domEventHandlers({
      keydown({ keyCode }, view) {
        const block = keyCode === compositionKey ? caretBlock(view.state, field) : undefined;
        if (block) openLine(view, block, 1);
        return false;
      },
      mousedown(event, view) {
        const { state } = view;
        const end = state.doc.length;
        const last = embedAround(state.field(field).blocks, end);
        const isBelow = event.clientY > view.documentTop + view.lineBlockAt(end).bottom;
        if (!last || !isBelow || !isPlainPress(event) || !state.facet(EditorView.editable)) {
          return false;
        }
        event.preventDefault();
        view.focus();
        return openLine(view, last, 1);
      },
    }),
  ];
}
