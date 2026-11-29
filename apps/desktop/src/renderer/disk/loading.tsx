import { Item } from "@jaquelene/ui/item";

const usageWidths = ["w-28", "w-48", "w-40", "w-56"];
const locationWidths = ["w-52", "w-36", "w-44"];

export function DiskLoading() {
  return (
    <Item.Sections role="status" aria-label="Measuring disk usage">
      <Item.Group aria-hidden>
        <Item.Body>
          <Item.Header>
            <Item.Title>Jaquelene’s data</Item.Title>
            <span className="h-3 w-16 self-center skeleton" />
          </Item.Header>
          <div className="h-2 rounded-full skeleton" />
        </Item.Body>
        {usageWidths.map((width) => (
          <Item.Root key={width}>
            <div className="flex min-w-0 items-start gap-3">
              <span className="size-2.5 shrink-0 rounded-full skeleton" />
              <Item.Content>
                <span className="h-3 w-16 skeleton" />
                <span className={`mt-1 h-3 max-w-full skeleton ${width}`} />
              </Item.Content>
            </div>
            <span className="h-3 w-12 shrink-0 skeleton" />
          </Item.Root>
        ))}
      </Item.Group>
      <Item.Section aria-hidden>
        <Item.SectionTitle>Locations</Item.SectionTitle>
        <Item.Group>
          {locationWidths.map((width) => (
            <Item.Root key={width}>
              <Item.Content>
                <span className="h-3 w-20 skeleton" />
                <span className={`mt-1 h-3 max-w-full skeleton ${width}`} />
              </Item.Content>
              <Item.Control>
                <span className="h-3 w-12 skeleton" />
                <span className="size-6 skeleton" />
              </Item.Control>
            </Item.Root>
          ))}
        </Item.Group>
      </Item.Section>
    </Item.Sections>
  );
}
