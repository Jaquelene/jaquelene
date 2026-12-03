import { Item } from "@jaquelene/ui/item";
import type { ReactNode } from "react";

interface Props {
  title: string;
  description: string;
  unknownFor: string;
  value: string;
  chart: ReactNode;
  children?: ReactNode;
}

export function UsageCard({ title, description, unknownFor, value, chart, children }: Props) {
  return (
    <Item.Group>
      <Item.Body>
        <Item.Header>
          <Item.Content>
            <Item.Title>{title}</Item.Title>
            <Item.Subtitle>
              {description}
              {unknownFor && ` · Unknown for ${unknownFor}`}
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
