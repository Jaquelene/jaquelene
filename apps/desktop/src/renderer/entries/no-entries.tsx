import { Button } from "@jaquelene/ui/button";
import { useOpenNewEntry } from "#renderer/entries/use-open-new-entry.ts";

export function NoEntries() {
  const openNewEntry = useOpenNewEntry();

  return (
    <div className="grid h-full place-content-center justify-items-center gap-4">
      <div className="grid justify-items-center gap-0.5">
        <h2 className="font-medium">No entries yet</h2>
        <p className="text-muted">Write down characters, places, rules or anything else</p>
      </div>
      <Button onClick={openNewEntry}>New entry</Button>
    </div>
  );
}
