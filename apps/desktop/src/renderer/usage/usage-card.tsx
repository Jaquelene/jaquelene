import { Item } from "@jaquelene/ui/item";
import type { ReactNode } from "react";
import { formatReplies } from "#renderer/usage/format-usage.ts";

interface Props {
  title: string;
  description: string;
  unknownReplies: number;
  value: string;
  chart: ReactNode;
  children?: ReactNode;
}

export function UsageCard({ title, description, unknownReplies, value, chart, children }: Props) {
  return (
    <Item.Group>
      <Item.Body>
        <Item.Header>
          <Item.Content>
            <Item.Title>{title}</Item.Title>
            <Item.Subtitle>
              {description}
              {unknownReplies > 0 && ` · Unknown for ${formatReplies(unknownReplies)}`}
            </Item.Subtitle>
          </Item.Content>
          <span className="tabular-nums">{value}</span>
        </Item.Header>
        {chart}
      </Item.Body>
      {children}
    </Item.Group>
  );
}
