import type { SyntaxNode } from "@lezer/common";
import { cn } from "cn";
import { memo } from "react";
import { type RenderCodeAction, RenderCodeActionContext } from "./code-block.tsx";
import { RenderImageContext, type RenderLink, RenderLinkContext } from "./custom-link.tsx";
import { renderBlock } from "./render-block.tsx";
import { getChildren } from "./syntax.ts";
import { useParsedMarkdown } from "./use-parsed-markdown.ts";

export type { RenderCodeAction } from "./code-block.tsx";
export type { MarkdownLink } from "./syntax.ts";
export { usePlainText } from "./use-parsed-markdown.ts";

interface BlockProps {
  node: SyntaxNode;
  text: string;
}

function isSameBlock(a: BlockProps, b: BlockProps) {
  return (
    a.node.name === b.node.name &&
    a.text.slice(a.node.from, a.node.to) === b.text.slice(b.node.from, b.node.to)
  );
}

const Block = memo(function Block({ node, text }: BlockProps) {
  return renderBlock(node, text);
}, isSameBlock);

interface Props {
  className?: string;
  text: string;
  isUnfinished?: boolean;
  renderLink?: RenderLink;
  renderImage?: RenderLink;
  renderCodeAction?: RenderCodeAction;
}

export function Markdown({
  className,
  text,
  isUnfinished = false,
  renderLink,
  renderImage,
  renderCodeAction,
}: Props) {
  const parsed = useParsedMarkdown(text, isUnfinished);

  return (
    <RenderLinkContext value={renderLink}>
      <RenderImageContext value={renderImage}>
        <RenderCodeActionContext value={renderCodeAction}>
          <div className={cn("markdown", className)}>
            {getChildren(parsed.tree.topNode).map((node) => (
              <Block key={node.from} node={node} text={parsed.text} />
            ))}
          </div>
        </RenderCodeActionContext>
      </RenderImageContext>
    </RenderLinkContext>
  );
}
