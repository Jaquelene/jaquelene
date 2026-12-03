import type { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";

export function caretOf(state: EditorState) {
  const { ranges, main } = state.selection;
  const isCaret = ranges.length === 1 && main.empty && state.facet(EditorView.editable);
  return isCaret ? main.head : undefined;
}
