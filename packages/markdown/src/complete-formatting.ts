import type { Tree } from "@lezer/common";
import type { Parse } from "./syntax.ts";

const unfinishedLink = /!?\[([^\]\n]*)\]\([^()\s]*$/;
const unfinishedMark = /[*_`\\]+$/;
const blankLine = /\n[ \t]*\n\s*$/;
const marks = /\*+|_+|`+/g;
const canPrecedeOpening = /[\s\p{Ps}\p{Pi}"'–—….,!?:*_]/u;

const containers = new Set(["Document", "Blockquote", "BulletList", "OrderedList", "ListItem"]);

function findLastBlock(tree: Tree) {
  let block = tree.topNode;
  while (containers.has(block.name) && block.lastChild) block = block.lastChild;
  return block;
}

function findOpenMarks(text: string, tree: Tree) {
  const block = findLastBlock(tree);
  const openMarks: string[] = [];
  if (block.name !== "Paragraph" && !block.name.startsWith("ATXHeading")) return openMarks;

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

export function completeFormatting(text: string, parse: Parse) {
  const shown = text.replace(unfinishedLink, "$1").replace(unfinishedMark, "");
  if (blankLine.test(shown)) return shown;

  const openMarks = findOpenMarks(shown, parse(shown));
  if (openMarks.length === 0) return shown;

  const completed = shown.trimEnd() + openMarks.reverse().join("");
  const isFormatted = findLastBlock(parse(completed)).lastChild?.to === completed.length;
  return isFormatted ? completed : shown;
}
