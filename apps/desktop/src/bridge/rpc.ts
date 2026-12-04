import { ApprovalRpcs } from "#bridge/approvals.ts";
import { AssetRpcs } from "#bridge/assets.ts";
import { AssistantRpcs } from "#bridge/assistant.ts";
import { CampaignRpcs } from "#bridge/campaigns.ts";
import { ChatRpcs } from "#bridge/chats.ts";
import { CompactionRpcs } from "#bridge/compaction.ts";
import { DiskRpcs } from "#bridge/disk.ts";
import { DocumentRpcs } from "#bridge/documents.ts";
import { ImageQueryRpcs } from "#bridge/image-query.ts";
import { LogCrashes, LogRpcs } from "#bridge/log.ts";
import { OpenRouterRpcs } from "#bridge/openrouter.ts";
import { ProviderRpcs } from "#bridge/providers.ts";
import { RecallRpcs } from "#bridge/recall.ts";
import { ReleaseNotesRpcs } from "#bridge/release-notes.ts";
import { ScenarioRpcs } from "#bridge/scenarios.ts";
import { SearchRpcs } from "#bridge/search-index.ts";
import { StatisticsRpcs } from "#bridge/statistics.ts";
import { ThemeRpcs } from "#bridge/theme.ts";
import { UpdaterRpcs } from "#bridge/updater.ts";
import { UsageRpcs } from "#bridge/usage.ts";

export class BackendRpcs extends OpenRouterRpcs.merge(
  ProviderRpcs,
  AssistantRpcs,
  ApprovalRpcs,
  AssetRpcs,
  CampaignRpcs,
  ChatRpcs,
  CompactionRpcs,
  DiskRpcs,
  DocumentRpcs,
  ImageQueryRpcs,
  LogRpcs,
  RecallRpcs,
  ReleaseNotesRpcs,
  ScenarioRpcs,
  SearchRpcs,
  StatisticsRpcs,
  ThemeRpcs,
  UpdaterRpcs,
  UsageRpcs,
).middleware(LogCrashes) {}
