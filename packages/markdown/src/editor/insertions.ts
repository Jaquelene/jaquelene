import type { EditorState, TransactionSpec } from "@codemirror/state";

export type Insertion = (state: EditorState, from: number, to: number) => TransactionSpec;

type Placement = "inline" | "line" | "paragraph";

function placeBlock(state: EditorState, from: number, placement: Placement) {
  const line = state.doc.lineAt(from);
  const lead = state.sliceDoc(line.from, from);
  const isMidLine = lead.trim() !== "";
  const previous = line.number > 1 ? state.doc.line(line.number - 1).text : "";
  const needsGap = placement === "paragraph" && (isMidLine || previous.trim() !== "");

  return {
    start: isMidLine ? line.from + lead.trimEnd().length : from,
    breaks: "\n".repeat(Number(isMidLine) + Number(needsGap)),
  };
}

export function insertMarkup(placement: Placement, before: string, after = ""): Insertion {
  return (state, from, to) => {
    const { start, breaks } =
      placement === "inline" ? { start: from, breaks: "" } : placeBlock(state, from, placement);
    return {
      changes: { from: start, to, insert: breaks + before + after },
      selection: { anchor: start + breaks.length + before.length },
    };
  };
}

export function insertLink(label: string, url: string): Insertion {
  const link = `[${label.replace(/[\\[\]`<*_~]/g, "\\$&")}](${url})`;

  return (state, from, to) => ({
    changes: { from, to, insert: state.sliceDoc(to, to + 1) === " " ? link : `${link} ` },
    selection: { anchor: from + link.length + 1 },
  });
}
