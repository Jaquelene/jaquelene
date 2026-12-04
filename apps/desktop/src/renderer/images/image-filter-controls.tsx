import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import FilterHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/FilterHorizontalIcon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Menu } from "@jaquelene/ui/menu";
import { useNavigate } from "@tanstack/react-router";
import type { ReactElement } from "react";
import type { Asset } from "#bridge/assets.ts";
import {
  filterImages,
  findImageFilters,
  type ImageFilterId,
  imageFilters,
  type UsageByAsset,
} from "#renderer/images/image-filters.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";

const segment =
  "flex min-w-0 items-center gap-1.5 border-r border-edge px-2 outline-none last:border-r-0 [&_svg]:size-3.5 [&_svg]:shrink-0";

export function useSetImageFilters() {
  const navigate = useNavigate({ from: "/images" });
  return (used: readonly ImageFilterId[]) =>
    void navigate({ search: used.length === 0 ? {} : { used: [...used] } });
}

interface Props {
  images: readonly Asset[];
  usage: UsageByAsset | undefined;
  active: readonly ImageFilterId[];
}

function FilterOptions({ images, usage, active }: Props) {
  const setFilters = useSetImageFilters();

  function toggle(id: ImageFilterId, checked: boolean) {
    setFilters(checked ? [...active, id] : active.filter((held) => held !== id));
  }

  return imageFilters.map(({ id, label, icon }) => (
    <Menu.CheckboxItem
      key={id}
      checked={active.includes(id)}
      onCheckedChange={(checked) => toggle(id, checked)}
    >
      <HugeiconsIcon icon={icon} />
      {label}
      <span className="ml-auto flex items-center gap-2.5 pl-4 text-muted tabular-nums">
        {usage && formatCount(filterImages(images, usage, [id]).length)}
        <span className="grid size-4 place-items-center">
          <Menu.CheckboxItemIndicator>
            <HugeiconsIcon icon={Tick02Icon} className="text-foreground" />
          </Menu.CheckboxItemIndicator>
        </span>
      </span>
    </Menu.CheckboxItem>
  ));
}

function FilterMenu({ trigger, ...props }: Props & { trigger: ReactElement }) {
  return (
    <Menu.Root>
      <Menu.Trigger render={trigger} />
      <Menu.Content align="end">
        <FilterOptions {...props} />
      </Menu.Content>
    </Menu.Root>
  );
}

export function ImageFilterButton(props: Props) {
  return (
    <FilterMenu
      {...props}
      trigger={
        <Button variant="ghost" className="shrink-0 interactive-quiet">
          <HugeiconsIcon icon={FilterHorizontalIcon} />
          Filter
        </Button>
      }
    />
  );
}

export function ImageFilterBar(props: Props) {
  const setFilters = useSetImageFilters();
  const summary = findImageFilters(props.active)
    .map(({ label }) => label)
    .join(", ");

  return (
    <div className="flex shrink-0 items-center border-b border-line px-3 py-2">
      <span className="inline-flex h-7 max-w-full items-stretch overflow-hidden rounded-lg surface-control">
        <span className={`${segment} text-muted`}>
          <HugeiconsIcon icon={FilterHorizontalIcon} />
          Usage
        </span>
        <FilterMenu
          {...props}
          trigger={
            <button type="button" className={`${segment} interactive`}>
              <span className="truncate">{summary}</span>
            </button>
          }
        />
        <button
          type="button"
          aria-label="Remove usage filter"
          className={`${segment} interactive-quiet px-1.5`}
          onClick={() => setFilters([])}
        >
          <HugeiconsIcon icon={Cancel01Icon} />
        </button>
      </span>
    </div>
  );
}
