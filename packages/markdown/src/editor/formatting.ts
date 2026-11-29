import { EditorSelection, type EditorState, type SelectionRange } from "@codemirror/state";
import type { EditorView, KeyBinding } from "@codemirror/view";

function findMarkers(state: EditorState, { from, to }: SelectionRange, marker: string) {
  const size = marker.length;
  const text = state.sliceDoc(from, to);
  const isWrapped = text.length >= size * 2 && text.startsWith(marker) && text.endsWith(marker);
  if (isWrapped && !text.slice(size, -size).includes(marker)) return "inside";

  const before = state.sliceDoc(Math.max(0, from - size), from);
  const after = state.sliceDoc(to, to + size);
  return before === marker && after === marker ? "outside" : undefined;
}

function toggle(marker: string) {
  const size = marker.length;

  return (view: EditorView) => {
    const { state } = view;
    const changes = state.changeByRange((range) => {
      const { from, to } = range;
      switch (findMarkers(state, range, marker)) {
        case "inside":
          return {
            changes: [
              { from, to: from + size },
              { from: to - size, to },
            ],
            range: EditorSelection.range(from, to - size * 2),
          };
        case "outside":
          return {
            changes: [
              { from: from - size, to: from },
              { from: to, to: to + size },
            ],
            range: EditorSelection.range(from - size, to - size),
          };
        case undefined:
          return {
            changes: [
              { from, insert: marker },
              { from: to, insert: marker },
            ],
            range: EditorSelection.range(from + size, to + size),
          };
      }
    });
    view.dispatch(changes, { scrollIntoView: true, userEvent: "input" });
    return true;
  };
}

export const formattingKeymap: readonly KeyBinding[] = [
  { key: "Mod-b", run: toggle("**") },
  { key: "Mod-i", run: toggle("_") },
  { key: "Mod-e", run: toggle("`") },
  { key: "Mod-Shift-x", run: toggle("~~") },
];
