import { Prec } from "@codemirror/state";
import { type Command, EditorView, keymap } from "@codemirror/view";
import { caretOf } from "#markdown/editor/caret.ts";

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

function onFirstVisualLine(view: EditorView, caret: number) {
  const here = view.coordsAtPos(caret);
  const start = view.coordsAtPos(0);
  return Boolean(here && start && here.top < start.bottom);
}

function takeFirstLine(view: EditorView) {
  const { doc } = view.state;
  const first = doc.line(1);
  if (hasAtomic(view, first.from, first.to)) return "";
  view.dispatch({
    changes: { from: 0, to: Math.min(first.to + 1, doc.length) },
    userEvent: "delete",
  });
  return first.text;
}

export function exitTop(exit: (carried: string) => void) {
  function exitWhen(
    atTop: (view: EditorView, caret: number) => boolean,
    carry: (view: EditorView) => string,
  ): Command {
    return (view) => {
      const caret = caretOf(view.state);
      if (caret === undefined || !atTop(view, caret)) return false;
      exit(carry(view));
      return true;
    };
  }

  return Prec.high(
    keymap.of([
      { key: "Backspace", run: exitWhen((_view, caret) => caret === 0, takeFirstLine) },
      { key: "ArrowUp", run: exitWhen(onFirstVisualLine, () => "") },
    ]),
  );
}

export function enterTop(view: EditorView, carried?: string) {
  const opensLine = carried !== undefined && view.state.doc.length > 0;
  view.dispatch({
    changes: { from: 0, insert: opensLine ? `${carried}\n` : (carried ?? "") },
    selection: { anchor: 0 },
    scrollIntoView: true,
  });
  view.focus();
}
