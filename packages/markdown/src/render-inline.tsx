import type { SyntaxNode } from "@lezer/common";
import { createElement, type ReactNode } from "react";
import { CustomImage, CustomLink } from "./custom-link.tsx";
import { getAddress, getHref, getLinkParts, readLink } from "./syntax.ts";

const formats: Partial<Record<string, "em" | "strong" | "del">> = {
  Emphasis: "em",
  StrongEmphasis: "strong",
  Strikethrough: "del",
};

const hiddenMarks = new Set(["EmphasisMark", "HeaderMark", "QuoteMark", "StrikethroughMark"]);

interface Options {
  from?: number;
  to?: number;
  insideLink?: boolean;
}

export function renderInline(
  parent: SyntaxNode,
  text: string,
  { from = parent.from, to = parent.to, insideLink = false }: Options = {},
) {
  const content: ReactNode[] = [];
  let position = from;
  for (let node = parent.childAfter(from); node && node.from < to; node = node.nextSibling) {
    content.push(text.slice(position, node.from), renderNode(node, text, insideLink));
    position = node.to;
  }
  content.push(text.slice(position, to));
  return content;
}

function renderNode(node: SyntaxNode, text: string, insideLink: boolean): ReactNode {
  if (hiddenMarks.has(node.name)) return null;

  const format = formats[node.name];
  if (format) {
    return createElement(format, { key: node.from }, renderInline(node, text, { insideLink }));
  }

  const source = text.slice(node.from, node.to);
  switch (node.name) {
    case "Escape":
      return source.slice(1);
    case "HardBreak":
      return <br key={node.from} />;
    case "Autolink":
    case "URL":
      return renderLink(node, text, insideLink);
    case "Image":
    case "Link": {
      const link = insideLink ? undefined : readLink(node, (from, to) => text.slice(from, to));
      const content = renderLink(node, text, insideLink);
      if (!link) return content;
      const Custom = node.name === "Image" ? CustomImage : CustomLink;
      return (
        <Custom key={node.from} link={link}>
          {content}
        </Custom>
      );
    }
    case "LiteralBrackets":
      return renderInline(node, text, { insideLink });
    case "InlineCode":
      return (
        <code key={node.from}>
          {source
            .replace(/^`+|`+$/g, "")
            .replaceAll("\n", " ")
            .trim()}
        </code>
      );
    default:
      return source;
  }
}

function renderLink(node: SyntaxNode, text: string, insideLink: boolean): ReactNode {
  const parts = getLinkParts(node);
  if (!parts) return renderInline(node, text, { insideLink });

  const { from, to } = parts.text;
  const content = renderInline(node, text, { from, to, insideLink: true });
  if (insideLink) return content;

  const url = text.slice(parts.url.from, parts.url.to);
  const href = getHref(url);
  if (href) {
    return (
      <a key={node.from} href={href} title={href} target="_blank" rel="noreferrer">
        {content}
      </a>
    );
  }

  return text.slice(from, to) === url ? content : [...content, ` (${getAddress(url)})`];
}
