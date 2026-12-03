import { StateEffect, StateField } from "@codemirror/state";
import { Decoration, EditorView } from "@codemirror/view";
import { insertEmbedsBelow } from "#markdown/editor/insertions.ts";
import { insertLater } from "#markdown/editor/pending-inserts.ts";
import type { MarkdownLink } from "#markdown/syntax.ts";

export type EmbedFiles = (files: readonly File[]) => Promise<readonly MarkdownLink[]>;

const aimed = StateEffect.define<number | null>();
const aimedLine = Decoration.line({ class: "md-drop-line" });

const aim = StateField.define<number | null>({
  create: () => null,
  update(at, { changes, effects }) {
    const latest = effects.findLast((effect) => effect.is(aimed));
    if (latest) return latest.value;
    return at === null ? null : changes.mapPos(at);
  },
  provide: (self) =>
    EditorView.decorations.compute([self, "doc"], (state) => {
      const at = state.field(self);
      return at === null
        ? Decoration.none
        : Decoration.set(aimedLine.range(state.doc.lineAt(at).from));
    }),
});

function hasFiles({ dataTransfer }: DragEvent) {
  return dataTransfer?.types.includes("Files") ?? false;
}

function lineEndAt(view: EditorView, y: number) {
  return view.lineBlockAtHeight(y - view.documentTop).to;
}

function aimAt(view: EditorView, at: number | null) {
  if (view.state.field(aim) !== at) view.dispatch({ effects: aimed.of(at) });
}

export function embedFiles(fromFiles: EmbedFiles) {
  function insert(view: EditorView, files: readonly File[]) {
    if (files.length === 0) return false;
    const links = fromFiles(files);
    insertLater(
      view,
      links.then((ready) => (ready.length > 0 ? insertEmbedsBelow(ready) : undefined)),
    );
    return true;
  }

  return [
    aim,
    EditorView.domEventHandlers({
      paste({ clipboardData }, view) {
        if (!clipboardData || view.state.readOnly || clipboardData.getData("text/plain") !== "") {
          return false;
        }
        return insert(view, [...clipboardData.files]);
      },
      dragover(event, view) {
        if (!hasFiles(event) || view.state.readOnly) return false;
        event.preventDefault();
        aimAt(view, lineEndAt(view, event.clientY));
        return true;
      },
      dragleave({ relatedTarget }, view) {
        if (!(relatedTarget instanceof Node && view.dom.contains(relatedTarget))) aimAt(view, null);
        return false;
      },
      drop(event, view) {
        if (!hasFiles(event) || view.state.readOnly) return false;
        event.preventDefault();
        view.dispatch({
          selection: { anchor: lineEndAt(view, event.clientY) },
          effects: aimed.of(null),
        });
        view.focus();
        return insert(view, [...(event.dataTransfer?.files ?? [])]);
      },
    }),
  ];
}
