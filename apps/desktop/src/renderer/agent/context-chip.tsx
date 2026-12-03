import CompassIcon from "@hugeicons-pro/core-stroke-rounded/CompassIcon";
import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Chip } from "@jaquelene/ui/chip";
import type { AgentContext } from "#bridge/agent.ts";
import type { Chat } from "#bridge/chats.ts";
import { defaultDocumentName, type DocumentSummary, getDocumentName } from "#bridge/documents.ts";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
import { documents } from "#renderer/documents/documents.ts";
import { type ReadableStore, useStoreSelection } from "#renderer/store.ts";

const icons = { Document: FileTextIcon, Campaign: CompassIcon } as const;

function useContextName({ _tag, id }: AgentContext) {
  const items: ReadableStore<readonly (Chat | DocumentSummary)[] | undefined> =
    _tag === "Campaign" ? campaigns : documents;
  const name = useStoreSelection(items, (list) => {
    const item = list?.find((candidate) => candidate.id === id);
    return item && ("title" in item ? item.title : getDocumentName(item));
  });
  return name ?? (_tag === "Campaign" ? "" : defaultDocumentName);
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
