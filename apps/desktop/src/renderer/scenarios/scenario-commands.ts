import Copy01Icon from "@hugeicons-pro/core-stroke-rounded/Copy01Icon";
import { toasts } from "@jaquelene/ui/toast";
import { useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { asListItem, deleteCommand } from "#renderer/items/delete-command.ts";
import type { ItemCommand } from "#renderer/items/item-command.tsx";
import type { ListItem } from "#renderer/items/list-item.ts";
import { renameCommand } from "#renderer/items/rename-command.ts";
import { deleteScenariosPrompt } from "#renderer/scenarios/delete-scenarios-dialog.tsx";
import { duplicateScenario, renameScenario, scenarioLink } from "#renderer/scenarios/scenarios.ts";

export function useScenarioCommands(): readonly ItemCommand<ListItem>[] {
  const navigate = useNavigate();

  return useMemo(
    () => [
      renameCommand("scenario", asListItem, renameScenario),
      {
        id: "duplicate",
        label: "Duplicate",
        icon: Copy01Icon,
        shortcut: { key: "d", command: true },
        single: true,
        run: ([item]) => {
          if (!item) return;
          duplicateScenario(item.id).then(
            (id) => navigate(scenarioLink(id)),
            () => toasts.add({ title: "Couldn’t duplicate the scenario" }),
          );
        },
      },
      deleteCommand(deleteScenariosPrompt, asListItem),
    ],
    [navigate],
  );
}
