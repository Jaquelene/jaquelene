import PlayIcon from "@hugeicons-pro/core-stroke-rounded/PlayIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Outlet } from "@tanstack/react-router";
import { Equal } from "effect";
import { useEffect } from "react";
import { HeaderActions } from "#renderer/app-shell/header-actions.tsx";
import { saveDocuments } from "#renderer/documents/documents.ts";
import {
  forgetDraftScenario,
  isBlankScenario,
  type OpenScenario,
  scenarios,
} from "#renderer/scenarios/scenarios.ts";
import { usePlayScenario } from "#renderer/scenarios/use-play-scenario.ts";
import { useStoreSelection } from "#renderer/store.ts";

export function ScenarioLayout({ openScenario }: { openScenario: OpenScenario }) {
  const { id } = openScenario.get();
  const saved = useStoreSelection(scenarios, (list) =>
    list?.find((scenario) => scenario.id === id),
  );
  const isBlank = useStoreSelection(openScenario, isBlankScenario);
  const { isStarting, play } = usePlayScenario();

  useEffect(() => () => forgetDraftScenario(id), [id]);

  useEffect(() => {
    if (
      saved &&
      openScenario.saveStatus.get() === "saved" &&
      !Equal.equals(saved, openScenario.get())
    ) {
      openScenario.receive(saved);
    }
  }, [saved, openScenario]);

  async function saveAll() {
    await saveDocuments();
    if (openScenario.saveStatus.get() !== "saved") await openScenario.save();
    if (openScenario.saveStatus.get() === "failed")
      throw new Error("The scenario couldn’t be saved");
  }

  return (
    <>
      <Outlet />
      <HeaderActions>
        <Button
          variant="accent"
          disabled={isStarting || isBlank}
          onClick={() => void play(id, saveAll)}
        >
          <HugeiconsIcon icon={PlayIcon} />
          Play
        </Button>
      </HeaderActions>
    </>
  );
}
