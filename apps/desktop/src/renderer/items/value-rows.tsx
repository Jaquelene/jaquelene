import { Item } from "@jaquelene/ui/item";

interface Row {
  label: string;
  value: string;
}

export function ValueRows({ title, rows }: { title: string; rows: readonly Row[] }) {
  return (
    <Item.Section>
      <Item.SectionTitle>{title}</Item.SectionTitle>
      <Item.Group>
        {rows.map(({ label, value }) => (
          <Item.Root key={label}>
            {label}
            <span className="text-muted tabular-nums">{value}</span>
          </Item.Root>
        ))}
      </Item.Group>
    </Item.Section>
  );
}
