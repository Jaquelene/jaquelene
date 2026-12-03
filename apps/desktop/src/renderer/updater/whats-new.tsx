import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Collapsible } from "@jaquelene/ui/collapsible";
import { Item } from "@jaquelene/ui/item";
import type { ReleaseNotes } from "#bridge/release-notes.ts";
import { formatVersion } from "#renderer/updater/describe-status.ts";

function ChangeList({ changes }: { changes: readonly string[] }) {
  return (
    <ul className="list-disc space-y-2 pl-4 marker:text-muted">
      {changes.map((change) => (
        <li key={change}>{change}</li>
      ))}
    </ul>
  );
}

interface Props {
  notes: ReleaseNotes;
  installed?: boolean;
}

export function WhatsNew({ notes: { from, to, features, fixes }, installed = false }: Props) {
  return (
    <section className="grid gap-4">
      <Item.Content>
        <Item.Title>What’s new since {formatVersion(from)}</Item.Title>
        <Item.Subtitle>
          {installed ? "Updated" : "Update"} to {formatVersion(to)}
        </Item.Subtitle>
      </Item.Content>
      {features.length > 0 ? (
        <>
          <ChangeList changes={features} />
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
