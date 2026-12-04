import { Effect } from "effect";
import { Toolkit } from "effect/ai";
import { ImageToolkit, makeImageToolHandlers } from "#main/assets/image-tools.ts";
import { CampaignToolkit, makeCampaignToolHandlers } from "#main/campaigns/campaign-tools.ts";
import { DocumentToolkit, makeDocumentToolHandlers } from "#main/documents/document-tools.ts";

export const AssistantToolkit = Toolkit.merge(DocumentToolkit, CampaignToolkit, ImageToolkit);

export const layerAssistantToolHandlers = AssistantToolkit.toLayer(
  Effect.gen(function* () {
    return {
      ...(yield* makeDocumentToolHandlers),
      ...(yield* makeCampaignToolHandlers),
      ...(yield* makeImageToolHandlers),
    };
  }),
);
