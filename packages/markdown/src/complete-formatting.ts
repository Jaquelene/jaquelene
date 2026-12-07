import type { SyntaxNode, Tree } from "@lezer/common";
import { isHeading, type Parse } from "./syntax.ts";

const linkLabel = String.raw`(!?)\[([^[\]\n]*(?:\[[^[\]\n]*\][^[\]\n]*)*)`;
const unfinishedLink = new RegExp(String.raw`${linkLabel}\]\([^()\s]*$`);
const unfinishedLabel = new RegExp(String.raw`${linkLabel}\]?$`);
const unfinishedMark = /(?<![*_`\\])[*_`\\]+$/;
const marks = /\*+|_+|`+/g;
const canPrecedeOpening = /[\s\p{Ps}\p{Pi}"'–—….,!?:*_]/u;

const containers = new Set(["Document", "Blockquote", "BulletList", "OrderedList", "ListItem"]);
const literalNodes = new Set(["Escape", "InlineCode", "FencedCode"]);

function findLastBlock(tree: Tree) {
  let block = tree.topNode;
  while (containers.has(block.name) && block.lastChild) block = block.lastChild;
  return block;
}

function findOpenMarks(text: string, tree: Tree) {
  const block = findLastBlock(tree);
  const openMarks: string[] = [];
  if (block.name !== "Paragraph" && !isHeading(block)) return openMarks;

  for (const { 0: mark, index } of text.slice(block.from).matchAll(marks)) {
    const from = block.from + index;
    const formatted = block.childAfter(from);
    const openMark = formatted ? mark.slice(0, Math.max(0, formatted.from - from)) : mark;
    const isOpening =
      canPrecedeOpening.test(text[from - 1] ?? "\n") && /\S/.test(text[from + mark.length] ?? "");
    if (!openMark || !isOpening) continue;

    openMarks.push(openMark);
    if (openMark.startsWith("`")) break;
  }
  return openMarks;
}

function isLiteral(tree: Tree, at: number) {
  for (let node: SyntaxNode | null = tree.resolveInner(at, 1); node; node = node.parent) {
    if (literalNodes.has(node.name)) return true;
  }
  return false;
}

function closeMarks(text: string, parse: Parse) {
  const openMarks = findOpenMarks(text, parse(text));
  if (openMarks.length === 0) return text;

  const completed = text + openMarks.reverse().join("");
  const isFormatted = findLastBlock(parse(completed)).lastChild?.to === completed.length;
  return isFormatted ? completed : text;
}

function showLabel(image: string | undefined, label = "") {
  return image ? "" : label;
}

function removeUnfinishedLabel(text: string, parse: Parse) {
  const match = unfinishedLabel.exec(text);
  if (!match || isLiteral(parse(text), match.index)) return text;
  const [, image, label] = match;
  return text.slice(0, match.index) + showLabel(image, label);
}

function completeFormatting(text: string, parse: Parse) {
  const shown = text
    .replace(unfinishedLink, (_, image, label) => showLabel(image, label))
    .trimEnd()
    .replace(unfinishedMark, "")
    .trimEnd();
  return removeUnfinishedLabel(closeMarks(shown, parse), parse);
}

export interface ParsedMarkdown {
  text: string;
  tree: Tree;
}

export function parseMarkdown(text: string, isUnfinished: boolean, parse: Parse): ParsedMarkdown {
  const shown = isUnfinished ? completeFormatting(text, parse) : text;
  return { text: shown, tree: parse(shown) };
}
