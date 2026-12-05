import { Outlet } from "@tanstack/react-router";
import { Equal } from "effect";
import { useEffect } from "react";
import {
  forgetDraftScenario,
  type OpenScenario,
  scenarios,
} from "#renderer/scenarios/scenarios.ts";
import { useStoreSelection } from "#renderer/store.ts";

export function ScenarioLayout({ openScenario }: { openScenario: OpenScenario }) {
  const { id } = openScenario.get();
  const saved = useStoreSelection(scenarios, (list) =>
    list?.find((scenario) => scenario.id === id),
  );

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

  return <Outlet />;
}
