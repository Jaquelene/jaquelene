import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import FilterHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/FilterHorizontalIcon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Chip } from "@jaquelene/ui/chip";
import { Menu } from "@jaquelene/ui/menu";
import { useNavigate } from "@tanstack/react-router";
import type { Asset, AssetUsage } from "#bridge/assets.ts";
import { filterImages, type ImageFilterId, imageFilters } from "#renderer/images/image-filters.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";

function useSetFilters() {
  const navigate = useNavigate({ from: "/images" });
  return (used: readonly ImageFilterId[]) =>
    void navigate({ search: used.length === 0 ? {} : { used: [...used] } });
}

interface Props {
  images: readonly Asset[];
  usage: Readonly<Record<string, AssetUsage>> | undefined;
  active: readonly ImageFilterId[];
}

export function ImageFilterControls({ images, usage, active }: Props) {
  const setFilters = useSetFilters();

  function toggle(id: ImageFilterId, checked: boolean) {
    setFilters(checked ? [...active, id] : active.filter((held) => held !== id));
  }

  return (
    <>
      {imageFilters
        .filter(({ id }) => active.includes(id))
        .map(({ id, label, icon }) => (
          <Chip
            key={id}
            icon={<HugeiconsIcon icon={icon} />}
            label={label}
            className="h-6 shrink-0 pr-0.5"
          >
            <button
              type="button"
              aria-label={`Remove ${label.toLowerCase()} filter`}
              className="interactive-quiet grid size-5 place-items-center rounded-sm"
              onClick={() => toggle(id, false)}
            >
              <HugeiconsIcon icon={Cancel01Icon} className="size-3" />
            </button>
          </Chip>
        ))}
      <Menu.Root>
        <Menu.Trigger render={<Button variant="ghost" className="shrink-0 interactive-quiet" />}>
          <HugeiconsIcon icon={FilterHorizontalIcon} />
          Filter
        </Menu.Trigger>
        <Menu.Content align="end">
          {imageFilters.map(({ id, label, icon }) => (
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
          ))}
        </Menu.Content>
      </Menu.Root>
    </>
  );
}
