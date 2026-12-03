import { Item } from "@jaquelene/ui/item";
import type { StatisticSection } from "#renderer/statistics/statistics.ts";
import { type ReadableStore, useStore } from "#renderer/store.ts";

interface Props<Values> {
  statistics: ReadableStore<Values | null | undefined>;
  sections: ReadonlyArray<StatisticSection<Values>>;
}

export function StatisticsPage<Values>({ statistics, sections }: Props<Values>) {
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
        <Item.Section key={title}>
          <Item.SectionTitle>{title}</Item.SectionTitle>
          <Item.Group>
            {statistics.map(({ label, format }) => (
              <Item.Root key={label}>
                {label}
                <span className="text-muted tabular-nums">{format(values)}</span>
              </Item.Root>
            ))}
          </Item.Group>
        </Item.Section>
      ))}
    </Item.Sections>
  );
}
