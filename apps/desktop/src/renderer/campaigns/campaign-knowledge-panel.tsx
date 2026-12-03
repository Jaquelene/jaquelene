import { Button } from "@jaquelene/ui/button";
import type { KnowledgeRole } from "#bridge/campaigns.ts";
import { getDocumentName } from "#bridge/documents.ts";
import type { KnowledgeSource } from "#renderer/campaigns/knowledge-source.ts";
import { openDocumentDialog } from "#renderer/documents/document-dialog-state.ts";
import { useStore } from "#renderer/store.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";

const roleLabels: Record<KnowledgeRole, string> = {
  world: "World",
  pc: "Your character",
  linked: "Linked",
};

interface Props {
  source: KnowledgeSource;
}

export function CampaignKnowledgeSummary({ source }: Props) {
  const summaries = useStore(source.summaries);
  return summaries ? formatCount(summaries.length) : "–";
}

export function CampaignKnowledgeDetails({ source }: Props) {
  const summaries = useStore(source.summaries) ?? [];

  if (summaries.length === 0) return <p className="text-muted">This campaign has no knowledge</p>;

  return (
    <>
      <ul className="-mx-2.5 grid">
        {summaries.map((summary) => (
          <li key={summary.id}>
            <Button
              variant="ghost"
              className="w-full justify-between"
              onClick={(event) => {
                const button = event.currentTarget;
                void openDocumentDialog(source, summary.id, () => button);
              }}
            >
              <span className="truncate">{getDocumentName(summary)}</span>
              <span className="shrink-0 text-muted">{roleLabels[summary.role]}</span>
            </Button>
          </li>
        ))}
      </ul>
      <p className="text-muted">Changes apply from the next message</p>
    </>
  );
}
