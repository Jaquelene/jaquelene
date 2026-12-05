import { type SyntaxNode, type SyntaxNodeRef, type Tree, TreeFragment } from "@lezer/common";
import { Autolink, parser as commonMark, Strikethrough, Table } from "@lezer/markdown";
import { literalBrackets } from "./literal-brackets.ts";

export const markdownSyntax = [
  Autolink,
  Strikethrough,
  Table,
  literalBrackets,
  { remove: ["HTMLBlock", "IndentedCode", "LinkReference", "SetextHeading"] },
];

export const markdownParser = commonMark.configure(markdownSyntax);

export type Parse = (text: string) => Tree;

export function createParser(): Parse {
  let parsedText = "";
  let tree = markdownParser.parse(parsedText);
  let fragments = TreeFragment.addTree(tree);

  return (text) => {
    if (text === parsedText) return tree;

    let start = 0;
    while (start < text.length && text[start] === parsedText[start]) start += 1;
    const change = { fromA: start, toA: parsedText.length, fromB: start, toB: text.length };

    parsedText = text;
    tree = markdownParser.parse(text, TreeFragment.applyChanges(fragments, [change]));
    fragments = TreeFragment.addTree(tree);
    return tree;
  };
}

function removeEscapes(text: string) {
  return text.replace(/\\([!-/:-@[-`{-~])/g, "$1");
}

export function getAddress(url: string) {
  return removeEscapes(url.replace(/^<(.*)>$/, "$1"));
}

const openableHref = /^(https?:\/\/|mailto:)/i;
const emailAddress = /^[^\s@/:]+@[^\s@/:]+\.[^\s@/:]+$/;

function toHref(address: string) {
  if (/^www\./i.test(address)) return `https://${address}`;
  if (emailAddress.test(address)) return `mailto:${address}`;
  return address;
}

export function getHref(url: string) {
  const href = toHref(getAddress(url));
  return openableHref.test(href) && URL.canParse(href) ? href : undefined;
}

export interface MarkdownLink {
  url: string;
  label: string;
}

export function isSameLink(a: MarkdownLink, b: MarkdownLink) {
  return a.url === b.url && a.label === b.label;
}

interface LinkParts {
  text: { from: number; to: number };
  url: { from: number; to: number };
}

export function getLinkParts(ref: SyntaxNodeRef): LinkParts | undefined {
  switch (ref.name) {
    case "URL":
      return { text: ref.node, url: ref.node };
    case "Autolink": {
      const url = ref.node.getChild("URL");
      return url ? { text: url, url } : undefined;
    }
    case "Image":
    case "Link": {
      const [open, close] = ref.node.getChildren("LinkMark");
      if (!open || !close) return undefined;
      const url = ref.node.getChildren("URL").find(({ from }) => from >= close.to);
      if (!url) return undefined;
      return { text: open.to === close.from ? url : { from: open.to, to: close.from }, url };
    }
    default:
      return undefined;
  }
}

export function readLink(
  ref: SyntaxNodeRef,
  read: (from: number, to: number) => string,
): MarkdownLink | undefined {
  const parts = getLinkParts(ref);
  if (!parts) return undefined;
  return {
    url: read(parts.url.from, parts.url.to),
    label: removeEscapes(read(parts.text.from, parts.text.to)),
  };
}

export function isHeading({ name }: SyntaxNode) {
  return name.startsWith("ATXHeading");
}

export function getChildren(parent: SyntaxNode) {
  const children: SyntaxNode[] = [];
  for (let child = parent.firstChild; child; child = child.nextSibling) children.push(child);
  return children;
}
