import { useParams, useRouter } from "@tanstack/react-router";
import { matchHref } from "#renderer/app-shell/match-href.ts";
import { forgetSectionPages } from "#renderer/app-shell/section-pages.ts";
import { DeleteDialog } from "#renderer/items/delete-dialog.tsx";
import { createDeletePrompt } from "#renderer/items/delete-prompt.ts";
import { deleteScenarios } from "#renderer/scenarios/scenarios.ts";

export const deleteScenariosPrompt = createDeletePrompt("scenario");

export function useOpenScenarioId() {
  return useParams({ strict: false, select: ({ scenarioId }) => scenarioId });
}

export function DeleteScenariosDialog() {
  const router = useRouter();
  const openId = useOpenScenarioId();

  async function deleteAll(scenarioIds: string[]) {
    if (openId !== undefined && scenarioIds.includes(openId)) {
      await router.navigate({ to: "/scenarios", replace: true });
    }
    await deleteScenarios(scenarioIds);
    forgetSectionPages((href) => {
      const [, { scenarioId }] = matchHref(router, href);
      return scenarioIds.some((id) => id === scenarioId);
    });
  }

  return <DeleteDialog deletePrompt={deleteScenariosPrompt} onDelete={deleteAll} />;
}
