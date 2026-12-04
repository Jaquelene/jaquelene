import FilterHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/FilterHorizontalIcon";
import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import Image01Icon from "@hugeicons-pro/core-stroke-rounded/Image01Icon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import type { ReactNode } from "react";
import { useImportImages } from "#renderer/images/image-reveal.ts";

interface Props {
  icon: IconSvgElement;
  title: string;
  hint: string;
  children: ReactNode;
}

function EmptyState({ icon, title, hint, children }: Props) {
  return (
    <div className="grid flex-1 place-content-center justify-items-center gap-1.5 p-6 text-center">
      <span className="mb-1.5 grid size-11 place-items-center rounded-xl bg-fill text-muted">
        <HugeiconsIcon icon={icon} className="size-5.5" />
      </span>
      <p className="font-medium">{title}</p>
      <p className="max-w-64 text-muted">{hint}</p>
      <div className="mt-2.5">{children}</div>
    </div>
  );
}

export function NoImages() {
  const importImages = useImportImages();
  return (
    <EmptyState
      icon={Image01Icon}
      title="No images yet"
      hint="Import images or drop them anywhere on this page."
    >
      <Button onClick={importImages}>
        <HugeiconsIcon icon={FolderOpenIcon} />
        Import images…
      </Button>
    </EmptyState>
  );
}

export function NoMatchingImages({ onShowAll }: { onShowAll: () => void }) {
  return (
    <EmptyState
      icon={FilterHorizontalIcon}
      title="No images match"
      hint="Try another search or filter."
    >
      <Button onClick={onShowAll}>Show all images</Button>
    </EmptyState>
  );
}
