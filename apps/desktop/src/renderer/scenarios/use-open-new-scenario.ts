import { useNavigate } from "@tanstack/react-router";
import { createDraftScenario, scenarioLink } from "#renderer/scenarios/scenarios.ts";

export function useOpenNewScenario() {
  const navigate = useNavigate();

  return () => navigate(scenarioLink(createDraftScenario()));
}
