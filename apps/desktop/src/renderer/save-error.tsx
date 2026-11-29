import { Button } from "@jaquelene/ui/button";
import type { Autosave } from "#renderer/autosave.ts";
import { useStore } from "#renderer/store.ts";

export function SaveError({ autosave }: { autosave: Autosave }) {
  if (useStore(autosave.saveStatus) !== "failed") return null;

  return (
    <div role="alert" className="flex items-center justify-between gap-2 text-danger">
      Couldn’t save your changes
      <Button className="text-foreground" onClick={autosave.save}>
        Try again
      </Button>
    </div>
  );
}
