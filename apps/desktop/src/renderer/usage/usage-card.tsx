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
      <div className="grid gap-5 py-4">
        <div className="flex justify-between gap-6">
          <div className="grid gap-0.5">
            <h2>{title}</h2>
            <p className="text-xs text-muted">
              {description}
              {unknownReplies > 0 && ` · Unknown for ${formatReplies(unknownReplies)}`}
            </p>
          </div>
          <span className="tabular-nums">{value}</span>
        </div>
        {chart}
      </div>
      {children}
    </Item.Group>
  );
}
