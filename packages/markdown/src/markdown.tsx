import type { SyntaxNode } from "@lezer/common";
import { cn } from "cn";
import { memo, useState } from "react";
import { type RenderCodeAction, RenderCodeActionContext } from "./code-block.tsx";
import { completeFormatting } from "./complete-formatting.ts";
import { RenderImageContext, type RenderLink, RenderLinkContext } from "./custom-link.tsx";
import { renderBlock } from "./render-block.tsx";
import { createParser, getChildren } from "./syntax.ts";

export type { RenderCodeAction } from "./code-block.tsx";
export type { MarkdownLink } from "./syntax.ts";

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
  const [parse] = useState(createParser);
  const shown = isUnfinished ? completeFormatting(text, parse) : text;

  return (
    <RenderLinkContext value={renderLink}>
      <RenderImageContext value={renderImage}>
        <RenderCodeActionContext value={renderCodeAction}>
          <div className={cn("markdown", className)}>
            {getChildren(parse(shown).topNode).map((node) => (
              <Block key={node.from} node={node} text={shown} />
            ))}
          </div>
        </RenderCodeActionContext>
      </RenderImageContext>
    </RenderLinkContext>
  );
}
