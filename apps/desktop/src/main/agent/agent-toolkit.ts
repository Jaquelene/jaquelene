import { Effect } from "effect";
import { Toolkit } from "effect/ai";
import { CampaignToolkit, makeCampaignToolHandlers } from "#main/campaigns/campaign-tools.ts";
import { DocumentToolkit, makeDocumentToolHandlers } from "#main/documents/document-tools.ts";

export const AgentToolkit = Toolkit.merge(DocumentToolkit, CampaignToolkit);

export const layerAgentToolHandlers = AgentToolkit.toLayer(
  Effect.gen(function* () {
    return { ...(yield* makeDocumentToolHandlers), ...(yield* makeCampaignToolHandlers) };
  }),
);
