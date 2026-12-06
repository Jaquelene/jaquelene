import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { useReturnShortcut } from "#renderer/app-shell/use-return-shortcut.ts";
import { pickAddActions, useAddActions } from "#renderer/files/add-actions.tsx";
import { useRevealFiles } from "#renderer/files/files-view.ts";
import { useOpenFolderId } from "#renderer/files/folders.ts";

export function FilesSidebar() {
  useReturnShortcut();
  const folderId = useOpenFolderId();
  const actions = useAddActions({ folderId, onAdded: useRevealFiles(folderId) });

  return (
    <Nav.Root aria-label="Files">
      {pickAddActions(actions, ["document", "folder", "import", "generate"]).map(
        ({ id, label, icon, run }) => (
          <Nav.Item key={id} render={<button type="button" />} onClick={run}>
            <HugeiconsIcon icon={icon} />
            {label}
          </Nav.Item>
        ),
      )}
    </Nav.Root>
  );
}
