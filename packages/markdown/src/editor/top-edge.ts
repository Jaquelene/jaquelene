import { invertedEffects, isolateHistory, redo, undo } from "@codemirror/commands";
import { type EditorState, Prec, StateEffect, StateField, Transaction } from "@codemirror/state";
import { type Command, EditorView, keymap } from "@codemirror/view";
import { unmarkedText } from "#markdown/editor/block-marks.ts";
import { caretOf } from "#markdown/editor/caret.ts";

const typingGroupDelay = 500;

export type TopExit = { caret: number } | { x: number };

export interface Top {
  defaultValue: string;
  onChange: (value: string) => void;
  onExit: (at: TopExit) => void;
}

export interface TopHandle {
  set: (value: string) => void;
  replace: (from: number, to: number, text: string) => void;
  enter: (x: number) => void;
  undo: () => void;
  redo: () => void;
}

interface TopState {
  value: string;
  typedAt: number;
}

const setTop = StateEffect.define<string>();

function topSetIn(tr: Transaction) {
  let value: string | undefined;
  for (const effect of tr.effects) if (effect.is(setTop)) value = effect.value;
  return value;
}

const topField = StateField.define<TopState>({
  create: () => ({ value: "", typedAt: 0 }),
  update(top, tr) {
    const value = topSetIn(tr);
    if (value === undefined) return tr.docChanged && top.typedAt ? { ...top, typedAt: 0 } : top;
    const typedAt = tr.isUserEvent("input.type") ? (tr.annotation(Transaction.time) ?? 0) : 0;
    return { value, typedAt };
  },
});

const topHistory = invertedEffects.of((tr) =>
  topSetIn(tr) === undefined ? [] : [setTop.of(tr.startState.field(topField).value)],
);

function topOf(state: EditorState) {
  return state.field(topField).value;
}

export function topChange(state: EditorState, value: string) {
  return state.field(topField, false) && topOf(state) !== value ? [setTop.of(value)] : [];
}

function hasAtomic(view: EditorView, from: number, to: number) {
  return view.state.facet(EditorView.atomicRanges).some((rangesOf) => {
    let found = false;
    rangesOf(view).between(from, to, () => {
      found = true;
      return false;
    });
    return found;
  });
}

function exitKeys(exit: (at: TopExit) => void) {
  function joinFirstLine(view: EditorView) {
    if (caretOf(view.state) !== 0) return false;
    const { doc } = view.state;
    const top = topOf(view.state);
    const first = doc.line(1);
    if (doc.length > 0 && !hasAtomic(view, first.from, first.to)) {
      const carried = unmarkedText(view.state, first);
      view.dispatch({
        changes: { from: 0, to: Math.min(first.to + 1, doc.length) },
        effects: carried ? setTop.of(top + carried) : [],
        userEvent: "delete",
        annotations: isolateHistory.of("full"),
      });
    }
    exit({ caret: top.length });
    return true;
  }

  function leaveFirstLine(view: EditorView) {
    const caret = caretOf(view.state);
    if (caret === undefined) return false;
    const here = view.coordsAtPos(caret);
    const start = view.coordsAtPos(0);
    if (!here || !start || here.top >= start.bottom) return false;
    exit({ x: here.left });
    return true;
  }

  return Prec.high(
    keymap.of([
      { key: "Backspace", run: joinFirstLine },
      { key: "ArrowUp", run: leaveFirstLine },
    ]),
  );
}

export function topEdge({ defaultValue, onChange, onExit }: Top) {
  return [
    topField.init(() => ({ value: defaultValue, typedAt: 0 })),
    topHistory,
    exitKeys(onExit),
    EditorView.updateListener.of((update) => {
      const value = topOf(update.state);
      if (value !== topOf(update.startState)) onChange(value);
    }),
  ];
}

function setValue(view: EditorView, value: string) {
  const { value: current, typedAt } = view.state.field(topField);
  if (value === current) return;
  const joinsTyping = Date.now() - typedAt < typingGroupDelay;
  view.dispatch({
    effects: setTop.of(value),
    userEvent: "input.type",
    annotations: joinsTyping ? Transaction.addToHistory.of(false) : [],
  });
}

function replace(view: EditorView, from: number, to: number, text: string) {
  const { state } = view;
  const top = topOf(state);
  const inserted = state.toText(text);
  const first = inserted.line(1);
  const head = top.slice(0, from) + first.text;
  const tail = top.slice(to);
  if (inserted.lines === 1) return setValue(view, head + tail);
  const flowed = inserted.sliceString(first.to + 1);
  const carried = flowed + tail;
  view.dispatch({
    changes: { from: 0, insert: state.doc.length > 0 ? `${carried}\n` : carried },
    effects: head === top ? [] : setTop.of(head),
    selection: { anchor: flowed.length },
    scrollIntoView: true,
    annotations: isolateHistory.of("full"),
  });
  view.focus();
}

function enter(view: EditorView, x: number) {
  const start = view.coordsAtPos(0);
  const anchor = start ? view.posAtCoords({ x, y: (start.top + start.bottom) / 2 }, false) : 0;
  view.dispatch({ selection: { anchor }, scrollIntoView: true });
  view.focus();
}

function keepingScroll(command: Command) {
  return (view: EditorView) => {
    const snapshot = view.scrollSnapshot();
    command(view);
    view.dispatch({ effects: snapshot });
  };
}

export function topHandle(viewOf: () => EditorView | null): TopHandle {
  function run<Args extends unknown[]>(action: (view: EditorView, ...args: Args) => void) {
    return (...args: Args) => {
      const view = viewOf();
      if (view?.state.field(topField, false)) action(view, ...args);
    };
  }

  return {
    set: run(setValue),
    replace: run(replace),
    enter: run(enter),
    undo: run(keepingScroll(undo)),
    redo: run(keepingScroll(redo)),
  };
}
