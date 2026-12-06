import { HugeiconsIcon } from "@hugeicons/react";
import { type KeyboardEvent, useId } from "react";
import { getEntryName, type ListedFile } from "#bridge/entries.ts";
import { entryIcons } from "#renderer/files/entry-look.tsx";
import { Thumbnail } from "#renderer/images/thumbnail.tsx";
import { arrowStep } from "#renderer/list-step.ts";
import { PanelCard } from "#renderer/side-panel/panel-card.tsx";
import { formatCount } from "#renderer/usage/format-usage.ts";
import { Pager, type PagerActions } from "#renderer/viewer/pager.tsx";
import type { ViewerListing } from "#renderer/viewer/viewer-listing.ts";

const windowSize = 5;

function windowAround(files: readonly ListedFile[], index: number) {
  const start = Math.max(
    0,
    Math.min(index - Math.floor(windowSize / 2), files.length - windowSize),
  );
  return files.slice(start, start + windowSize);
}

function FileIcon({ file }: { file: ListedFile }) {
  if (file.kind === "image") return <Thumbnail imageId={file.id} />;
  return <HugeiconsIcon icon={entryIcons[file.kind]} className="size-4 shrink-0" />;
}

interface Props extends PagerActions {
  listing: ViewerListing;
  index: number;
  onShow: (fileId: string) => void;
}

export function ListingNavigation({
  listing: { name, files, total },
  index,
  onPrevious,
  onNext,
  onShow,
}: Props) {
  const currentId = useId();

  function handleKeyDown(event: KeyboardEvent) {
    const step = arrowStep(event.key);
    const target = step === undefined ? undefined : files[index + step];
    if (!target) return;
    event.preventDefault();
    onShow(target.id);
  }

  return (
    <PanelCard>
      <header className="flex items-center gap-2">
        <h3 className="min-w-0 flex-1 truncate text-muted">{name}</h3>
        <span className="text-xs text-muted tabular-nums">
          {formatCount(index + 1)} of {formatCount(total)}
        </span>
        <div className="-mr-2 flex">
          <Pager onPrevious={onPrevious} onNext={onNext} className="size-6" />
        </div>
      </header>
      <div
        role="listbox"
        tabIndex={0}
        aria-label={name}
        aria-activedescendant={currentId}
        className="-mx-2 grid gap-0.5 rounded-lg"
        onKeyDown={handleKeyDown}
        onMouseDown={(event) => event.preventDefault()}
      >
        {windowAround(files, index).map((file) => {
          const isCurrent = file === files[index];
          return (
            <div
              key={file.id}
              id={isCurrent ? currentId : undefined}
              role="option"
              aria-selected={isCurrent}
              className="interactive-quiet flex h-8 items-center gap-2 rounded-lg px-2 aria-selected:wash aria-selected:text-foreground"
              onClick={isCurrent ? undefined : () => onShow(file.id)}
            >
              <FileIcon file={file} />
              <span className="truncate">{getEntryName(file)}</span>
            </div>
          );
        })}
      </div>
    </PanelCard>
  );
}
