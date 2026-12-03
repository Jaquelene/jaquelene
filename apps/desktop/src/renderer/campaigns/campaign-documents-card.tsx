import { Button } from "@jaquelene/ui/button";
import { Schema } from "effect";
import type { CampaignDocumentRole } from "#bridge/campaigns.ts";
import { getDocumentName } from "#bridge/documents.ts";
import type { CampaignDocumentSource } from "#renderer/campaigns/campaign-document-source.ts";
import { openDocumentDialog } from "#renderer/documents/document-dialog-state.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { PanelCard } from "#renderer/side-panel/panel-card.tsx";
import { useStore } from "#renderer/store.ts";

const openPreference = createPreference("campaign.panel.documents", Schema.Boolean, true);

const roleLabels: Record<CampaignDocumentRole, string> = {
  instructions: "System instructions",
  world: "World",
  pc: "Your character",
  linked: "Linked",
};

export function CampaignDocumentsCard({ source }: { source: CampaignDocumentSource }) {
  const summaries = useStore(source.summaries) ?? [];

  return (
    <PanelCard title="Documents" openPreference={openPreference}>
      {summaries.length === 0 ? (
        <p className="text-muted">This campaign has no documents</p>
      ) : (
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
      )}
    </PanelCard>
  );
}
