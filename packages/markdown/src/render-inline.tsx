import type { SyntaxNode } from "@lezer/common";
import { createElement, Fragment, type ReactNode } from "react";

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
      return renderAnchor(node, source.slice(1, -1), source.slice(1, -1), insideLink);
    case "Escape":
      return source.slice(1);
    case "HardBreak":
      return <br key={node.from} />;
    case "Image":
    case "Link":
      return renderLink(node, text, insideLink);
    case "InlineCode":
      return renderCode(node, source);
    case "URL":
      return renderAnchor(node, source, source, insideLink);
    default:
      return source;
  }
}

function renderCode(node: SyntaxNode, source: string) {
  const mark = node.firstChild;
  const markLength = mark ? mark.to - mark.from : 0;
  return (
    <code key={node.from}>
      {source.slice(markLength, -markLength).replaceAll("\n", " ").trim()}
    </code>
  );
}

function renderLink(node: SyntaxNode, text: string, insideLink: boolean) {
  const [open, close] = node.getChildren("LinkMark");
  if (!open || !close) return text.slice(node.from, node.to);

  const { to: from } = open;
  const { from: to } = close;
  const url = node.getChildren("URL").find((child) => child.from >= close.to);
  if (url) {
    const label = renderInline(node, text, { from, to, insideLink: true });
    return renderAnchor(node, text.slice(url.from, url.to), label, insideLink);
  }

  return (
    <Fragment key={node.from}>
      {text.slice(node.from, from)}
      {renderInline(node, text, { from, to, insideLink })}
      {text.slice(to, node.to)}
    </Fragment>
  );
}

function getHref(url: string) {
  const address = url.replace(/^<|>$/g, "").replace(/\\([!-/:-@[-`{-~])/g, "$1");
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
