import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import ArrowDown02Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown02Icon";
import ArrowUp02Icon from "@hugeicons-pro/core-stroke-rounded/ArrowUp02Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Menu } from "@jaquelene/ui/menu";
import {
  imageSorting,
  opposite,
  type SortDirection,
  sortedBy,
  type SortFieldId,
  sortFieldIds,
  sortFields,
} from "#renderer/images/sorting.ts";
import { usePreference } from "#renderer/preferences/preference.ts";

const directionIcons = { asc: ArrowUp02Icon, desc: ArrowDown02Icon };
const tick = <HugeiconsIcon icon={Tick02Icon} />;

export function SortMenu() {
  const [sorting, setSorting] = usePreference(imageSorting);
  const field = sortFields[sorting.field];

  return (
    <Menu.Root>
      <Menu.Trigger
        render={
          <Button
            variant="ghost"
            aria-label={`Sort by ${field.label}, ${field.directions[sorting.direction]}`}
            className="shrink-0 interactive-quiet"
          />
        }
      >
        <HugeiconsIcon icon={directionIcons[sorting.direction]} />
        {field.label}
        <HugeiconsIcon icon={ArrowDown01Icon} />
      </Menu.Trigger>
      <Menu.Content align="end">
        <Menu.Group>
          <Menu.GroupLabel>Sort by</Menu.GroupLabel>
          <Menu.RadioGroup
            value={sorting.field}
            onValueChange={(next: SortFieldId) => setSorting(sortedBy(next))}
          >
            {sortFieldIds.map((id) => (
              <Menu.RadioItem key={id} value={id} indicator={tick} closeOnClick>
                {sortFields[id].label}
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Group>
        <Menu.Separator />
        <Menu.Group>
          <Menu.GroupLabel>Order</Menu.GroupLabel>
          <Menu.RadioGroup
            value={sorting.direction}
            onValueChange={(direction: SortDirection) => setSorting({ ...sorting, direction })}
          >
            {[field.first, opposite[field.first]].map((direction) => (
              <Menu.RadioItem key={direction} value={direction} indicator={tick} closeOnClick>
                <HugeiconsIcon icon={directionIcons[direction]} />
                {field.directions[direction]}
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Group>
      </Menu.Content>
    </Menu.Root>
  );
}
