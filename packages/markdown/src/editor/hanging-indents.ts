import { syntaxTree } from "@codemirror/language";
import { type EditorState, type Line, RangeSetBuilder } from "@codemirror/state";
import { Decoration, type EditorView } from "@codemirror/view";
import { visibleDecorations } from "#markdown/editor/visible-decorations.ts";

const hangingMarks = new Set(["HeaderMark", "ListMark", "QuoteMark"]);

function measure(text: string, tabSize: number) {
  let width = 0;
  for (const character of text) width += character === "\t" ? tabSize - (width % tabSize) : 1;
  return width;
}

function getStyle(state: EditorState, line: Line) {
  const tree = syntaxTree(state);
  let end = line.from;
  let isHeading = false;

  while (true) {
    while (end < line.to && /[ \t]/.test(line.text.charAt(end - line.from))) end += 1;
    const mark = tree.resolveInner(end, 1);
    if (end === line.to || mark.from !== end || !hangingMarks.has(mark.name)) break;
    isHeading ||= mark.name === "HeaderMark" && end === line.from;
    end = mark.to;
  }
  if (end === line.from) return undefined;

  const width = measure(line.text.slice(0, end - line.from), state.tabSize);
  const indent = `text-indent: -${width}ch`;
  return isHeading ? indent : `padding-inline-start: ${width}ch; ${indent}`;
}

function decorate({ state, visibleRanges }: EditorView) {
  const builder = new RangeSetBuilder<Decoration>();
  for (const { from, to } of visibleRanges) {
    for (let position = from; position <= to;) {
      const line = state.doc.lineAt(position);
      const style = getStyle(state, line);
      if (style) builder.add(line.from, line.from, Decoration.line({ attributes: { style } }));
      position = line.to + 1;
    }
  }
  return builder.finish();
}

export const hangingIndents = visibleDecorations(decorate);
