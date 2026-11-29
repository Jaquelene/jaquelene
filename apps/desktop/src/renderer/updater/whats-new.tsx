import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Collapsible } from "@jaquelene/ui/collapsible";
import type { ReactNode } from "react";
import type { ReleaseNotes } from "#bridge/release-notes.ts";

function ChangeList({ changes }: { changes: readonly string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-4 marker:text-muted">
      {changes.map((change) => (
        <li key={change}>{change}</li>
      ))}
    </ul>
  );
}

interface Props {
  notes: ReleaseNotes;
  installed?: boolean;
  featureLimit?: number;
  seeAll?: ReactNode;
}

export function WhatsNew({
  notes: { from, to, features, fixes },
  installed = false,
  featureLimit = Infinity,
  seeAll,
}: Props) {
  return (
    <section className="grid gap-3">
      <header className="grid gap-0.5">
        <h2 className="font-medium">What’s new since {from}</h2>
        <p className="text-xs text-muted">
          {installed ? "Updated" : "Update"} to {to}
        </p>
      </header>
      {features.length > 0 ? (
        <>
          <ChangeList changes={features.slice(0, featureLimit)} />
          {features.length > featureLimit && seeAll}
          {fixes.length > 0 && (
            <Collapsible.Root>
              <Collapsible.Trigger className="-ml-1.5">
                {fixes.length} {fixes.length === 1 ? "fix" : "fixes"}
                <HugeiconsIcon icon={ArrowRight01Icon} />
              </Collapsible.Trigger>
              <Collapsible.Panel>
                <div className="pt-2">
                  <ChangeList changes={fixes} />
                </div>
              </Collapsible.Panel>
            </Collapsible.Root>
          )}
        </>
      ) : (
        <ChangeList changes={fixes} />
      )}
    </section>
  );
}
