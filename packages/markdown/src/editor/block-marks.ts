import { syntaxTree } from "@codemirror/language";
import type { EditorState, Line } from "@codemirror/state";

const blockMarks = new Set(["HeaderMark", "ListMark", "QuoteMark"]);

export function leadingBlockMarks(state: EditorState, line: Line) {
  const tree = syntaxTree(state);
  let end = line.from;
  let isHeading = false;

  while (true) {
    while (end < line.to && /[ \t]/.test(line.text.charAt(end - line.from))) end += 1;
    const mark = tree.resolveInner(end, 1);
    if (end === line.to || mark.from !== end || !blockMarks.has(mark.name)) break;
    isHeading ||= mark.name === "HeaderMark" && end === line.from;
    end = mark.to;
  }
  return { end, isHeading };
}
