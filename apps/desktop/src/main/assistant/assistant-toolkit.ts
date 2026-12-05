import { Effect } from "effect";
import { Toolkit } from "effect/ai";
import { CampaignToolkit, makeCampaignToolHandlers } from "#main/campaigns/campaign-tools.ts";
import { DocumentToolkit, makeDocumentToolHandlers } from "#main/documents/document-tools.ts";
import { ImageToolkit, makeImageToolHandlers } from "#main/images/image-tools.ts";
import { makeScenarioToolHandlers, ScenarioToolkit } from "#main/scenarios/scenario-tools.ts";

export const AssistantToolkit = Toolkit.merge(
  DocumentToolkit,
  ScenarioToolkit,
  CampaignToolkit,
  ImageToolkit,
);

export const layerAssistantToolHandlers = AssistantToolkit.toLayer(
  Effect.gen(function* () {
    return {
      ...(yield* makeDocumentToolHandlers),
      ...(yield* makeScenarioToolHandlers),
      ...(yield* makeCampaignToolHandlers),
      ...(yield* makeImageToolHandlers),
    };
  }),
);
