import { Item } from "@jaquelene/ui/item";

interface Props {
  label: string;
  description: string;
  color: string;
  value: string;
}

export function SeriesItem({ label, description, color, value }: Props) {
  return (
    <Item.Root>
      <div className="flex min-w-0 gap-3">
        <span className={`mt-1.25 size-2.5 shrink-0 rounded-full ${color}`} />
        <Item.Content>
          <div>{label}</div>
          <Item.Description>{description}</Item.Description>
        </Item.Content>
      </div>
      <span className="shrink-0 text-muted tabular-nums">{value}</span>
    </Item.Root>
  );
}
