import type { EditorState, TransactionSpec } from "@codemirror/state";
import type { MarkdownLink } from "#markdown/syntax.ts";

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

function formatLink({ label, url }: MarkdownLink) {
  return `[${label.replace(/[\\[\]`<*_~]/g, "\\$&")}](${url})`;
}

export function formatEmbed(link: MarkdownLink) {
  return `!${formatLink(link)}`;
}

export function insertLink(label: string, url: string): Insertion {
  const link = formatLink({ label, url });

  return (state, from, to) => ({
    changes: { from, to, insert: state.sliceDoc(to, to + 1) === " " ? link : `${link} ` },
    selection: { anchor: from + link.length + 1 },
  });
}

function formatEmbeds(links: readonly MarkdownLink[]) {
  return links.map(formatEmbed).join("\n");
}

export function insertEmbeds(links: readonly MarkdownLink[]): Insertion {
  const embeds = formatEmbeds(links);

  return (_state, from, to) => ({
    changes: { from, to, insert: embeds },
    selection: { anchor: from + embeds.length },
  });
}

export function insertEmbedsBelow(links: readonly MarkdownLink[]): Insertion {
  const embeds = formatEmbeds(links);

  return (state, _from, to) => {
    const line = state.doc.lineAt(to);
    const isBlank = line.text.trim() === "";
    const above = isBlank && line.number > 1 ? state.doc.line(line.number - 1) : line;
    const breaks = Number(!isBlank) + Number(above.text.trim() !== "");
    const start = isBlank ? line.from : line.to;
    const insert = "\n".repeat(breaks) + embeds;
    return {
      changes: { from: start, to: line.to, insert },
      selection: { anchor: start + insert.length },
    };
  };
}
