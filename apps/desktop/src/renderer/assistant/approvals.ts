import type { ApprovalAction } from "#bridge/approvals.ts";
import { getScenarioTitle } from "#bridge/scenarios.ts";
import type { ReplyStep } from "#bridge/steps.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { useStoreSelection } from "#renderer/store.ts";

export const approvals = createLiveValue((backend) => backend.WatchApprovals());

function isActionOf(step: ReplyStep, action: ApprovalAction) {
  switch (action._tag) {
    case "EditDocument":
      return step._tag === "EditDocument" && step.id === action.documentId;
    case "CreateDocument":
      return step._tag === "CreateDocument" && step.name === action.name;
    case "EditScenario":
      return step._tag === "EditScenario" && step.id === action.scenarioId;
    case "CreateScenario":
      return step._tag === "CreateScenario" && getScenarioTitle(step) === action.title;
  }
}

export function useAwaitsApproval(step: ReplyStep) {
  return useStoreSelection(
    approvals,
    (pending) => pending?.some(({ action }) => isActionOf(step, action)) ?? false,
  );
}
