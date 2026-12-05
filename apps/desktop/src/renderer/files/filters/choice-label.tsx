import { HugeiconsIcon } from "@hugeicons/react";
import type { Choice } from "#renderer/files/filters/facets.ts";

export function ChoiceLabel({ icon, label }: Choice) {
  return (
    <>
      {icon && <HugeiconsIcon icon={icon} />}
      <span className="truncate">{label}</span>
    </>
  );
}
