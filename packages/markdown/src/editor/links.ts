import { syntaxTree } from "@codemirror/language";
import type { Range } from "@codemirror/state";
import { Decoration, type EditorView } from "@codemirror/view";
import { visibleDecorations } from "#markdown/editor/visible-decorations.ts";
import { getHref, getLinkParts } from "#markdown/syntax.ts";

const linkMark = Decoration.mark({ class: "md-link" });
const syntaxMark = Decoration.mark({ class: "md-mark" });

function decorate({ state, visibleRanges }: EditorView) {
  const marks: Range<Decoration>[] = [];
  let linkEnd = 0;

  for (const { from, to } of visibleRanges) {
    syntaxTree(state).iterate({
      from,
      to,
      enter({ node }) {
        const parts = getLinkParts(node);
        if (!parts) return;

        const { text, url } = parts;
        if (node.from < text.from) marks.push(syntaxMark.range(node.from, text.from));
        if (text.to < node.to) marks.push(syntaxMark.range(text.to, node.to));
        if (node.from < linkEnd) return;

        if (getHref(state.sliceDoc(url.from, url.to))) {
          marks.push(linkMark.range(text.from, text.to));
        }
        linkEnd = node.to;
      },
    });
  }
  return Decoration.set(marks, true);
}

export const links = visibleDecorations(decorate);
