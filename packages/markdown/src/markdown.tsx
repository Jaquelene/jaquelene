import type { SyntaxNode } from "@lezer/common";
import { memo, useState } from "react";
import { completeFormatting } from "./complete-formatting.ts";
import { renderBlock } from "./render-block.tsx";
import { createParser, getChildren } from "./syntax.ts";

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
  text: string;
  isUnfinished?: boolean;
}

export function Markdown({ text, isUnfinished = false }: Props) {
  const [parse] = useState(createParser);
  const shown = isUnfinished ? completeFormatting(text, parse) : text;

  return (
    <div className="markdown">
      {getChildren(parse(shown).topNode).map((node) => (
        <Block key={node.from} node={node} text={shown} />
      ))}
    </div>
  );
}
