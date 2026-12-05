import { useRouter } from "@tanstack/react-router";
import { forgetItemPages } from "#renderer/app-shell/section-pages.ts";
import { DeleteDialog } from "#renderer/items/delete-dialog.tsx";
import { createDeletePrompt } from "#renderer/items/delete-prompt.ts";
import { KeptPiecesWarning } from "#renderer/scenarios/kept-pieces-warning.tsx";
import { deleteScenarios } from "#renderer/scenarios/scenarios.ts";
import { useOpenScenarioId } from "#renderer/scenarios/use-open-scenario-id.ts";

export const deleteScenariosPrompt = createDeletePrompt("scenario");

export function DeleteScenariosDialog() {
  const router = useRouter();
  const openId = useOpenScenarioId();

  async function deleteAll(scenarioIds: string[]) {
    if (openId !== undefined && scenarioIds.includes(openId)) {
      await router.navigate({ to: "/", replace: true });
    }
    await deleteScenarios(scenarioIds);
    forgetItemPages(router, "scenarioId", scenarioIds);
  }

  return (
    <DeleteDialog
      deletePrompt={deleteScenariosPrompt}
      onDelete={deleteAll}
      renderWarning={(items) => <KeptPiecesWarning items={items} />}
    />
  );
}
