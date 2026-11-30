import { syntaxTree } from "@codemirror/language";
import type { Range } from "@codemirror/state";
import { Decoration, type EditorView } from "@codemirror/view";
import { styleTags } from "@lezer/highlight";
import { visibleDecorations } from "#markdown/editor/visible-decorations.ts";
import { getHref, getLinkParts } from "#markdown/syntax.ts";

const linkText = Decoration.mark({ class: "md-link" });
const markup = Decoration.mark({ class: "md-mark" });

function decorate({ state, visibleRanges }: EditorView) {
  const decorations: Range<Decoration>[] = [];
  let linkEnd = 0;

  for (const { from, to } of visibleRanges) {
    syntaxTree(state).iterate({
      from,
      to,
      enter(node) {
        const parts = getLinkParts(node);
        if (!parts) return;

        const { text, url } = parts;
        if (node.from < text.from) decorations.push(markup.range(node.from, text.from));
        if (text.to < node.to) decorations.push(markup.range(text.to, node.to));
        if (node.from < linkEnd) return;

        if (getHref(state.sliceDoc(url.from, url.to))) {
          decorations.push(linkText.range(text.from, text.to));
        }
        linkEnd = node.to;
      },
    });
  }
  return Decoration.set(decorations, true);
}

export const unstyledLinkMarks = { props: [styleTags({ LinkMark: [] })] };

export const linkStyles = visibleDecorations(decorate);
