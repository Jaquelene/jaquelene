import { syntaxTree } from "@codemirror/language";
import { type DecorationSet, type EditorView, ViewPlugin, type ViewUpdate } from "@codemirror/view";

interface Options {
  dependsOnSelection?: boolean;
}

export function visibleDecorations(
  decorate: (view: EditorView) => DecorationSet,
  { dependsOnSelection = false }: Options = {},
) {
  class VisibleDecorations {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = decorate(view);
    }

    update({ docChanged, viewportChanged, selectionSet, startState, state, view }: ViewUpdate) {
      const isReparsed = syntaxTree(startState) !== syntaxTree(state);
      const isReselected = dependsOnSelection && selectionSet;
      if (docChanged || viewportChanged || isReparsed || isReselected) {
        this.decorations = decorate(view);
      }
    }
  }

  return ViewPlugin.fromClass(VisibleDecorations, {
    decorations: ({ decorations }) => decorations,
  });
}
