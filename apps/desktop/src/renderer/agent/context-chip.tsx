import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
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

interface Props {
  context: AgentContext;
  onRemove: () => void;
}

export function ContextChip({ context, onRemove }: Props) {
  const name = useContextName(context);

  return (
    <Chip icon={<HugeiconsIcon icon={icons[context._tag]} />} label={name} className="h-6">
      <button
        type="button"
        aria-label={`Don’t share ${name}`}
        className="interactive-quiet -mr-0.5 grid size-4 shrink-0 place-items-center rounded-sm [&_svg]:size-3"
        onClick={onRemove}
      >
        <HugeiconsIcon icon={Cancel01Icon} />
      </button>
    </Chip>
  );
}
