import type { AnySetting } from "@jaquelene/settings";
import { Menu } from "@jaquelene/ui/menu";
import { Link } from "@tanstack/react-router";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { campaignLink, campaigns } from "#renderer/campaigns/campaigns.ts";
import { useStore } from "#renderer/store.ts";

const overridingCampaigns = createLiveValue((backend) => backend.WatchOverridingCampaigns());

export function OverriddenIn({ setting }: { setting: Pick<AnySetting, "key"> }) {
  const ids = new Set(useStore(overridingCampaigns)?.[setting.key]);
  const overriding = (useStore(campaigns) ?? []).filter(({ id }) => ids.has(id));
  if (overriding.length === 0) return null;
  const count = overriding.length;

  return (
    <Menu.Root>
      <Menu.Trigger className="w-fit text-link hover:underline">
        Overridden in {count} {count === 1 ? "campaign" : "campaigns"}
      </Menu.Trigger>
      <Menu.Content>
        {overriding.map(({ id, title }) => (
          <Menu.Item key={id} render={<Link {...campaignLink(id)} />}>
            {title}
          </Menu.Item>
        ))}
      </Menu.Content>
    </Menu.Root>
  );
}
