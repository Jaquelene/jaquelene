import { Item } from "@jaquelene/ui/item";
import type { LiveChatStatistics } from "#renderer/statistics/chat-statistics.ts";
import { statisticSections } from "#renderer/statistics/statistics.ts";
import { useStore } from "#renderer/store.ts";

export function StatisticsPage({ statistics }: { statistics: LiveChatStatistics }) {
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
      {statisticSections.map(({ title, statistics }) => (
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
