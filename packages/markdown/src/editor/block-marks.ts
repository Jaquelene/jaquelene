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

function trimmedEnd(line: Line, to: number) {
  return line.from + line.text.slice(0, to - line.from).trimEnd().length;
}

export function unmarkedText(state: EditorState, line: Line) {
  const from = leadingBlockMarks(state, line).end;
  const end = trimmedEnd(line, line.to);
  const closing = syntaxTree(state).resolveInner(end, -1);
  const isClosing = closing.name === "HeaderMark" && closing.to === end && closing.from >= from;
  const to = isClosing ? trimmedEnd(line, closing.from) : end;
  return state.doc.sliceString(from, Math.max(from, to));
}
