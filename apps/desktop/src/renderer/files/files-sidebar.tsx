import { Shell } from "@jaquelene/ui/shell";
import { CreateButton } from "#renderer/app-shell/create-button.tsx";
import { useReturnShortcut } from "#renderer/app-shell/use-return-shortcut.ts";
import { useImportFiles } from "#renderer/files/files-view.ts";

export function FilesSidebar() {
  useReturnShortcut();
  const importFiles = useImportFiles();

  return (
    <Shell.SidebarHeader title="Files">
      <CreateButton label="Import files…" onClick={importFiles} />
    </Shell.SidebarHeader>
  );
}
