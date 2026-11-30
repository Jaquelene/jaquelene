import { syntaxTree } from "@codemirror/language";
import { type DecorationSet, type EditorView, ViewPlugin, type ViewUpdate } from "@codemirror/view";

export function visibleDecorations(decorate: (view: EditorView) => DecorationSet) {
  class VisibleDecorations {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = decorate(view);
    }

    update({ docChanged, viewportChanged, startState, state, view }: ViewUpdate) {
      if (docChanged || viewportChanged || syntaxTree(startState) !== syntaxTree(state)) {
        this.decorations = decorate(view);
      }
    }
  }

  return ViewPlugin.fromClass(VisibleDecorations, {
    decorations: ({ decorations }) => decorations,
  });
}
