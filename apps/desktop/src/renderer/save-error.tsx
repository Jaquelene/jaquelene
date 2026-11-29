import { Button } from "@jaquelene/ui/button";
import type { Autosave } from "#renderer/autosave.ts";
import { useStore } from "#renderer/store.ts";

export function SaveError({ autosave }: { autosave: Autosave }) {
  if (useStore(autosave.saveStatus) !== "failed") return null;

  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-2 border-b border-line py-2 pr-2 pl-4 text-danger"
    >
      Couldn’t save your changes
      <Button className="text-foreground" onClick={autosave.save}>
        Try again
      </Button>
    </div>
  );
}
