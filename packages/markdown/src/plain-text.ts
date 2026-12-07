import type { SyntaxNodeRef } from "@lezer/common";
import { type ParsedMarkdown, parseMarkdown } from "./complete-formatting.ts";
import { markdownParser, type Parse } from "./syntax.ts";

const marks = new Set([
  "CodeInfo",
  "CodeMark",
  "EmphasisMark",
  "HeaderMark",
  "HorizontalRule",
  "LinkMark",
  "LinkTitle",
  "ListMark",
  "QuoteMark",
  "StrikethroughMark",
]);
const linksWithTargets = new Set(["Image", "Link"]);

interface Cut {
  to: number;
  text: string;
}

function cutOf(ref: SyntaxNodeRef): Cut | undefined {
  if (ref.name === "Escape") return { to: ref.from + 1, text: "" };
  if (ref.name === "TableDelimiter") {
    const isDelimiterRow = ref.node.parent?.name === "Table";
    return isDelimiterRow ? { to: ref.to + 1, text: "" } : { to: ref.to, text: " " };
  }
  const isLinkTarget = ref.name === "URL" && linksWithTargets.has(ref.node.parent?.name ?? "");
  return marks.has(ref.name) || isLinkTarget ? { to: ref.to, text: "" } : undefined;
}

export function readPlainText({ text: markdown, tree }: ParsedMarkdown) {
  const parts: string[] = [];
  let at = 0;
  tree.iterate({
    enter: (ref) => {
      const cut = cutOf(ref);
      if (!cut) return;
      parts.push(markdown.slice(at, ref.from), cut.text);
      at = cut.to;
      return false;
    },
  });
  parts.push(markdown.slice(at));
  return parts.join("");
}

const parse: Parse = (text) => markdownParser.parse(text);

export function toPlainText(markdown: string, { isUnfinished = false } = {}) {
  return readPlainText(parseMarkdown(markdown, isUnfinished, parse));
}
