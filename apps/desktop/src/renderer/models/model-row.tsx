import StarIcon from "@hugeicons-pro/core-stroke-rounded/StarIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import type { ReactNode } from "react";
import type { ModelOption } from "#renderer/models/model-choice.ts";
import { PickerRow } from "#renderer/models/picker-row.tsx";

interface Props {
  option: ModelOption;
  isSelected: boolean;
  isFavorite: boolean;
  onSelect: () => void;
  onToggleFavorite: () => void;
  leading?: ReactNode;
  effort?: string | undefined;
  details?: ReactNode;
}

export function ModelRow({
  option: { model },
  isSelected,
  isFavorite,
  onSelect,
  onToggleFavorite,
  leading,
  effort,
  details,
}: Props) {
  return (
    <PickerRow
      isSelected={isSelected}
      onSelect={onSelect}
      trailing={
        <>
          {details}
          <IconButton
            aria-label={
              isFavorite ? `Remove ${model.name} from favorites` : `Add ${model.name} to favorites`
            }
            aria-pressed={isFavorite}
            className="size-6 opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 aria-pressed:text-favorite aria-pressed:opacity-100 [&_svg]:size-3.5 aria-pressed:[&_svg]:fill-current"
            onClick={onToggleFavorite}
          >
            <HugeiconsIcon icon={StarIcon} />
          </IconButton>
        </>
      }
    >
      {leading}
      <span className="truncate">{model.name}</span>
      {effort && <span className="shrink-0 text-muted">{effort}</span>}
    </PickerRow>
  );
}
