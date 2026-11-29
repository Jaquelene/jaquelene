import { Item } from "@jaquelene/ui/item";
import { DiskTraceKind } from "#bridge/disk.ts";

function SkeletonRows({ count }: { count: number }) {
  return Array.from({ length: count }, (_, index) => (
    <Item.Root key={index}>
      <Item.Content>
        <span className="h-3 w-20 max-w-full skeleton" />
        <span className="mt-1 h-3 w-48 max-w-full skeleton" />
      </Item.Content>
      <span className="h-3 w-12 shrink-0 skeleton" />
    </Item.Root>
  ));
}

export function DiskLoading() {
  return (
    <Item.Sections role="status" aria-label="Loading disk usage">
      <Item.Group aria-hidden>
        <Item.Body>
          <Item.Header className="h-5 items-center">
            <span className="h-3 w-32 skeleton" />
            <span className="h-3 w-16 skeleton" />
          </Item.Header>
          <div className="h-2 rounded-full skeleton" />
        </Item.Body>
        <SkeletonRows count={DiskTraceKind.literals.length} />
      </Item.Group>
      <Item.Section aria-hidden>
        <div className="mx-4 my-1 h-3 w-20 skeleton" />
        <Item.Group>
          <SkeletonRows count={3} />
        </Item.Group>
      </Item.Section>
    </Item.Sections>
  );
}
