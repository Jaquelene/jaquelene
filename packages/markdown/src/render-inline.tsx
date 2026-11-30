import type { SyntaxNode } from "@lezer/common";
import { createElement, Fragment, type ReactNode } from "react";
import { CustomLink } from "./custom-link.tsx";
import { getLinkParts, readLink, removeEscapes } from "./syntax.ts";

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
    case "Autolink":
      return renderInline(node, text, { from: node.from + 1, to: node.to - 1, insideLink });
    case "Escape":
      return source.slice(1);
    case "HardBreak":
      return <br key={node.from} />;
    case "Image":
      return renderLink(node, text, insideLink);
    case "Link": {
      const link = insideLink ? undefined : readLink(node, (from, to) => text.slice(from, to));
      const content = renderLink(node, text, insideLink);
      if (!link) return content;
      return (
        <CustomLink key={node.from} link={link}>
          {content}
        </CustomLink>
      );
    }
    case "InlineCode":
      return (
        <code key={node.from}>
          {source
            .replace(/^`+|`+$/g, "")
            .replaceAll("\n", " ")
            .trim()}
        </code>
      );
    case "URL":
      return renderAnchor(node, source, source, insideLink);
    default:
      return source;
  }
}

function renderLink(node: SyntaxNode, text: string, insideLink: boolean) {
  const parts = getLinkParts(node);
  if (!parts) return text.slice(node.from, node.to);

  const { label } = parts;
  if (parts.url) {
    const url = text.slice(parts.url.from, parts.url.to);
    const content =
      label.from === label.to ? url : renderInline(node, text, { ...label, insideLink: true });
    return renderAnchor(node, url, content, insideLink);
  }

  return (
    <Fragment key={node.from}>
      {text.slice(node.from, label.from)}
      {renderInline(node, text, { ...label, insideLink })}
      {text.slice(label.to, node.to)}
    </Fragment>
  );
}

function getHref(url: string) {
  const address = removeEscapes(url.replace(/^<|>$/g, ""));
  const href = /^www\./i.test(address) ? `https://${address}` : address;
  return /^https:\/\//i.test(href) ? href : undefined;
}

function renderAnchor(node: SyntaxNode, url: string, label: ReactNode, insideLink: boolean) {
  const href = insideLink ? undefined : getHref(url);
  return href ? (
    <a key={node.from} href={href} title={href} target="_blank" rel="noreferrer">
      {label}
    </a>
  ) : (
    <Fragment key={node.from}>{label}</Fragment>
  );
}
