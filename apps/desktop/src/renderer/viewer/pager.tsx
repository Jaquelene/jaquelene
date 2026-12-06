import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Shortcut } from "@jaquelene/ui/keyboard";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useEffect } from "react";
import { useStore } from "#renderer/store.ts";
import { viewerListing } from "#renderer/viewer/viewer-listing.ts";

const loadAheadCount = 3;

export const previousShortcut: Shortcut = { key: "ArrowLeft" };
export const nextShortcut: Shortcut = { key: "ArrowRight" };

export interface PagerActions {
  readonly onPrevious: (() => void) | undefined;
  readonly onNext: (() => void) | undefined;
}

export function usePager(fileId: string, showFile: (fileId: string) => void) {
  const listing = useStore(viewerListing);
  const files = listing?.files ?? [];
  const index = files.findIndex(({ id }) => id === fileId);
  const isNearEnd = index >= 0 && index >= files.length - loadAheadCount;

  useEffect(() => {
    if (isNearEnd) listing?.loadMore();
  }, [isNearEnd, listing]);

  if (!listing || index < 0) return null;
  const previousId = files[index - 1]?.id;
  const nextId = files[index + 1]?.id;
  return {
    listing,
    index,
    previousId,
    nextId,
    onPrevious: previousId === undefined ? undefined : () => showFile(previousId),
    onNext: nextId === undefined ? undefined : () => showFile(nextId),
  };
}

export function Pager({ onPrevious, onNext, className }: PagerActions & { className?: string }) {
  return (
    <>
      <TooltipButton
        label="Previous"
        shortcut={previousShortcut}
        disabled={!onPrevious}
        className={className}
        onClick={onPrevious}
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} />
      </TooltipButton>
      <TooltipButton
        label="Next"
        shortcut={nextShortcut}
        disabled={!onNext}
        className={className}
        onClick={onNext}
      >
        <HugeiconsIcon icon={ArrowRight01Icon} />
      </TooltipButton>
    </>
  );
}
