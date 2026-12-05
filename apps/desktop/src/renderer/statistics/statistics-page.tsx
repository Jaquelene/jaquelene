import { Item } from "@jaquelene/ui/item";
import type { ReactNode } from "react";
import { ValueRows } from "#renderer/items/value-rows.tsx";
import type { StatisticSection } from "#renderer/statistics/statistics.ts";
import { type ReadableStore, useStore } from "#renderer/store.ts";

interface Props<Values> {
  statistics: ReadableStore<Values | null | undefined>;
  sections: ReadonlyArray<StatisticSection<Values>>;
  children?: ReactNode;
}

export function StatisticsPage<Values>({ statistics, sections, children }: Props<Values>) {
  const values = useStore(statistics);

  if (!values) {
    return (
      <Item.Group>
        <Item.Root className="text-danger">Couldn’t load the statistics.</Item.Root>
      </Item.Group>
    );
  }

  return (
    <Item.Sections>
      {sections.map(({ title, statistics }) => (
        <ValueRows
          key={title}
          title={title}
          rows={statistics.map(({ label, format }) => ({ label, value: format(values) }))}
        />
      ))}
      {children}
    </Item.Sections>
  );
}
