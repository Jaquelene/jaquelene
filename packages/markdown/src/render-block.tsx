import type { SyntaxNode } from "@lezer/common";
import { createElement, type ReactNode } from "react";
import { renderInline } from "./render-inline.tsx";
import { getChildren } from "./syntax.ts";

export function renderBlock(node: SyntaxNode, text: string): ReactNode {
  const key = node.from;
  const renderChildren = () => getChildren(node).map((child) => renderBlock(child, text));

  switch (node.name) {
    case "Paragraph":
      return <p key={key}>{renderInline(node, text)}</p>;
    case "ATXHeading1":
    case "ATXHeading2":
    case "ATXHeading3":
    case "ATXHeading4":
    case "ATXHeading5":
    case "ATXHeading6":
      return createElement(`h${node.name.slice(-1)}`, { key }, renderInline(node, text));
    case "Blockquote":
      return <blockquote key={key}>{renderChildren()}</blockquote>;
    case "BulletList":
      return <ul key={key}>{renderChildren()}</ul>;
    case "OrderedList":
      return (
        <ol key={key} start={Number.parseInt(text.slice(node.from), 10)}>
          {renderChildren()}
        </ol>
      );
    case "ListItem":
      return <li key={key}>{renderChildren()}</li>;
    case "FencedCode":
      return (
        <pre key={key}>
          <code>{node.getChildren("CodeText").map(({ from, to }) => text.slice(from, to))}</code>
        </pre>
      );
    case "HorizontalRule":
      return <hr key={key} />;
    case "Table":
      return renderTable(node, text);
    default:
      return null;
  }
}

function getAlignment(column: string) {
  if (!column.endsWith(":")) return undefined;
  return column.startsWith(":") ? "center" : "right";
}

function getCells(row: SyntaxNode) {
  const cells: (SyntaxNode | null)[] = [];
  let cell: SyntaxNode | null = null;
  for (const child of getChildren(row)) {
    if (child.name === "TableCell") {
      cell = child;
    } else {
      if (child.from > row.from) cells.push(cell);
      cell = null;
    }
  }
  return cell ? [...cells, cell] : cells;
}

function renderTable(table: SyntaxNode, text: string) {
  const [header, divider, ...rows] = getChildren(table);
  if (!header || !divider) return null;

  const alignments = text
    .slice(divider.from, divider.to)
    .split("|")
    .map((column) => column.trim())
    .filter((column) => column !== "")
    .map(getAlignment);

  const renderRow = (row: SyntaxNode, Cell: "th" | "td") => {
    const cells = getCells(row);
    return (
      <tr key={row.from}>
        {alignments.map((textAlign, index) => {
          const cell = cells[index];
          return (
            <Cell key={index} style={{ textAlign }}>
              {cell && renderInline(cell, text)}
            </Cell>
          );
        })}
      </tr>
    );
  };

  return (
    <table key={table.from}>
      <thead>{renderRow(header, "th")}</thead>
      <tbody>{rows.map((row) => renderRow(row, "td"))}</tbody>
    </table>
  );
}
