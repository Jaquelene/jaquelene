import { Link } from "@tanstack/react-router";
import { Fragment } from "react";
import { type FilePlace, usageOf, type Use } from "#bridge/files.ts";
import { campaignLink } from "#renderer/campaigns/campaigns.ts";
import { placePhrases } from "#renderer/files/file-usage.ts";
import { fileUsage } from "#renderer/files/files.ts";
import { scenarioLink } from "#renderer/scenarios/scenarios.ts";
import { PanelCard, PanelRow } from "#renderer/side-panel/panel-card.tsx";
import { useStore } from "#renderer/store.ts";
import { fileLink } from "#renderer/viewer/viewer-history.ts";

const linkClass = "hover:underline";

function PlaceLink({ place, use: { id, name } }: { place: FilePlace; use: Use }) {
  switch (place) {
    case "scenarios":
      return (
        <Link {...scenarioLink(id)} className={linkClass}>
          {name}
        </Link>
      );
    case "campaigns":
      return (
        <Link {...campaignLink(id)} className={linkClass}>
          {name}
        </Link>
      );
    case "documents":
      return (
        <Link {...fileLink(id)} className={linkClass}>
          {name}
        </Link>
      );
    case "chats":
      return name;
  }
}

export function UsageCard({ fileId }: { fileId: string }) {
  const usage = usageOf(useStore(fileUsage) ?? {}, fileId);
  const places = placePhrases.filter(([place]) => usage[place].length > 0);
  if (places.length === 0) return null;

  return (
    <PanelCard>
      <h3 className="text-muted">Used in</h3>
      <dl className="grid gap-2">
        {places.map(([place, phrase]) => (
          <PanelRow key={place} label={phrase} className="min-w-0 text-right">
            {usage[place].map((use, index) => (
              <Fragment key={use.id}>
                {index > 0 && ", "}
                <PlaceLink place={place} use={use} />
              </Fragment>
            ))}
          </PanelRow>
        ))}
      </dl>
    </PanelCard>
  );
}
