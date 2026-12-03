import CompassIcon from "@hugeicons-pro/core-stroke-rounded/CompassIcon";
import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Chip } from "@jaquelene/ui/chip";
import type { AgentContext } from "#bridge/agent.ts";
import { defaultDocumentName, getDocumentName } from "#bridge/documents.ts";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
import { documents } from "#renderer/documents/documents.ts";
import { useStoreSelection } from "#renderer/store.ts";

const icons = { Document: FileTextIcon, Campaign: CompassIcon } as const;

function useContextName({ _tag, id }: AgentContext) {
  const document = useStoreSelection(documents, (summaries) =>
    summaries?.find((summary) => summary.id === id),
  );
  const campaign = useStoreSelection(campaigns, (summaries) =>
    summaries?.find((summary) => summary.id === id),
  );
  if (_tag === "Campaign") return campaign?.title ?? "";
  return document ? getDocumentName(document) : defaultDocumentName;
}

export function ContextChip({ context }: { context: AgentContext }) {
  return (
    <Chip
      icon={<HugeiconsIcon icon={icons[context._tag]} />}
      label={useContextName(context)}
      className="h-6"
    />
  );
}
