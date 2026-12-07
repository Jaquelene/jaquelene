import type { SyntaxNodeRef, Tree } from "@lezer/common";
import { markdownParser } from "./syntax.ts";

const marks = new Set([
  "CodeInfo",
  "CodeMark",
  "EmphasisMark",
  "HeaderMark",
  "LinkMark",
  "LinkTitle",
  "ListMark",
  "QuoteMark",
  "StrikethroughMark",
  "TableDelimiter",
]);
const linksWithTargets = new Set(["Image", "Link"]);

function isMarkup(ref: SyntaxNodeRef) {
  if (marks.has(ref.name)) return true;
  return ref.name === "URL" && linksWithTargets.has(ref.node.parent?.name ?? "");
}

export function readPlainText(tree: Tree, markdown: string) {
  const parts: string[] = [];
  let at = 0;
  tree.iterate({
    enter: (ref) => {
      if (!isMarkup(ref)) return;
      parts.push(markdown.slice(at, ref.from), ref.name === "TableDelimiter" ? " " : "");
      at = ref.to;
      return false;
    },
  });
  parts.push(markdown.slice(at));
  return parts.join("");
}

export function toPlainText(markdown: string) {
  return readPlainText(markdownParser.parse(markdown), markdown);
}
