import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import FilterHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/FilterHorizontalIcon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Menu } from "@jaquelene/ui/menu";
import { useNavigate } from "@tanstack/react-router";
import type { ComponentProps, ReactElement } from "react";
import type { Asset } from "#bridge/assets.ts";
import {
  filterImages,
  type ImageFilter,
  type ImageFilterId,
  imageFilters,
  type UsageByAsset,
} from "#renderer/images/image-filters.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";

const segment =
  "flex min-w-0 items-center gap-1.5 border-r border-edge px-2 outline-none last:border-r-0 [&_svg]:size-3.5 [&_svg]:shrink-0";

export function useSetImageFilter() {
  const navigate = useNavigate({ from: "/images" });
  return (usage: ImageFilterId | undefined) => void navigate({ search: usage ? { usage } : {} });
}

interface Props {
  images: readonly Asset[];
  usage: UsageByAsset | undefined;
  filter: ImageFilter | undefined;
}

function FilterOptions({ images, usage, filter }: Props) {
  const setFilter = useSetImageFilter();

  return (
    <Menu.RadioGroup value={filter?.id ?? null} onValueChange={setFilter}>
      {imageFilters.map((option) => (
        <Menu.RadioItem key={option.id} value={option.id}>
          <HugeiconsIcon icon={option.icon} />
          {option.label}
          <span className="ml-auto flex items-center gap-2.5 pl-4 text-muted tabular-nums">
            {usage && formatCount(filterImages(images, usage, option).length)}
            <span className="grid size-4 place-items-center">
              <Menu.RadioItemIndicator>
                <HugeiconsIcon icon={Tick02Icon} className="text-foreground" />
              </Menu.RadioItemIndicator>
            </span>
          </span>
        </Menu.RadioItem>
      ))}
    </Menu.RadioGroup>
  );
}

interface MenuProps extends Props, Pick<ComponentProps<typeof Menu.Content>, "align"> {
  trigger: ReactElement;
}

function FilterMenu({ trigger, align, ...props }: MenuProps) {
  return (
    <Menu.Root>
      <Menu.Trigger render={trigger} />
      <Menu.Content align={align}>
        <FilterOptions {...props} />
      </Menu.Content>
    </Menu.Root>
  );
}

export function ImageFilterButton(props: Omit<Props, "filter">) {
  return (
    <FilterMenu
      {...props}
      filter={undefined}
      align="end"
      trigger={
        <Button variant="ghost" className="shrink-0 interactive-quiet">
          <HugeiconsIcon icon={FilterHorizontalIcon} />
          Filter
        </Button>
      }
    />
  );
}

export function ImageFilterBar({ filter, ...props }: Props & { filter: ImageFilter }) {
  const setFilter = useSetImageFilter();

  return (
    <div className="flex shrink-0 items-center border-b border-line px-3 py-2">
      <span className="inline-flex h-7 max-w-full items-stretch overflow-hidden rounded-lg surface-control">
        <span className={`${segment} text-muted`}>
          <HugeiconsIcon icon={FilterHorizontalIcon} />
          Usage
        </span>
        <FilterMenu
          {...props}
          filter={filter}
          trigger={
            <button type="button" className={`${segment} interactive`}>
              <HugeiconsIcon icon={filter.icon} />
              <span className="truncate">{filter.label}</span>
            </button>
          }
        />
        <button
          type="button"
          aria-label="Remove usage filter"
          className={`${segment} interactive-quiet px-1.5`}
          onClick={() => setFilter(undefined)}
        >
          <HugeiconsIcon icon={Cancel01Icon} />
        </button>
      </span>
    </div>
  );
}
