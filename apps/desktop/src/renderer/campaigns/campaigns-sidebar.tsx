import { Nav } from "@jaquelene/ui/nav";
import { Shell } from "@jaquelene/ui/shell";
import { useNavigate } from "@tanstack/react-router";
import { useRef } from "react";
import { CreateButton } from "#renderer/app-shell/create-button.tsx";
import { CampaignList } from "#renderer/campaigns/campaign-list.tsx";

export function CampaignsSidebar() {
  const navigate = useNavigate();
  const newCampaign = useRef<HTMLButtonElement>(null);

  return (
    <>
      <Shell.SidebarHeader title="Campaigns">
        <CreateButton
          ref={newCampaign}
          label="New campaign"
          onClick={() => void navigate({ to: "/campaigns/new" })}
        />
      </Shell.SidebarHeader>
      <Nav.Root aria-label="Campaigns">
        <CampaignList focusWhenEmpty={newCampaign} />
      </Nav.Root>
    </>
  );
}
