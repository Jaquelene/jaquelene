import { CampaignRpcs } from "#bridge/campaigns.ts";
import { ChatRpcs } from "#bridge/chats.ts";
import { DiskRpcs } from "#bridge/disk.ts";
import { EntryRpcs } from "#bridge/entries.ts";
import { OpenRouterRpcs } from "#bridge/openrouter.ts";
import { ProviderRpcs } from "#bridge/providers.ts";
import { ReleaseNotesRpcs } from "#bridge/release-notes.ts";
import { ThemeRpcs } from "#bridge/theme.ts";
import { UpdaterRpcs } from "#bridge/updater.ts";
import { UsageRpcs } from "#bridge/usage.ts";

export class BackendRpcs extends OpenRouterRpcs.merge(
  ProviderRpcs,
  CampaignRpcs,
  ChatRpcs,
  DiskRpcs,
  EntryRpcs,
  ReleaseNotesRpcs,
  ThemeRpcs,
  UpdaterRpcs,
  UsageRpcs,
) {}
