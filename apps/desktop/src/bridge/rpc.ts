import { ApprovalRpcs } from "#bridge/approvals.ts";
import { AssistantRpcs } from "#bridge/assistant.ts";
import { CampaignRpcs } from "#bridge/campaigns.ts";
import { ChatRpcs } from "#bridge/chats.ts";
import { CompactionRpcs } from "#bridge/compaction.ts";
import { DiskRpcs } from "#bridge/disk.ts";
import { DocumentRpcs } from "#bridge/documents.ts";
import { FileQueryRpcs } from "#bridge/file-query.ts";
import { FileRpcs } from "#bridge/files.ts";
import { FolderRpcs } from "#bridge/folders.ts";
import { ImageRpcs } from "#bridge/images.ts";
import { LogCrashes, LogRpcs } from "#bridge/log.ts";
import { OpenRouterRpcs } from "#bridge/openrouter.ts";
import { ProviderRpcs } from "#bridge/providers.ts";
import { ReleaseNotesRpcs } from "#bridge/release-notes.ts";
import { ScenarioRpcs } from "#bridge/scenarios.ts";
import { SearchRpcs } from "#bridge/search-index.ts";
import { SettingsRpcs } from "#bridge/settings.ts";
import { StatisticsRpcs } from "#bridge/statistics.ts";
import { UpdaterRpcs } from "#bridge/updater.ts";
import { UsageRpcs } from "#bridge/usage.ts";

export class BackendRpcs extends OpenRouterRpcs.merge(
  ProviderRpcs,
  AssistantRpcs,
  ApprovalRpcs,
  CampaignRpcs,
  ChatRpcs,
  CompactionRpcs,
  DiskRpcs,
  DocumentRpcs,
  FileQueryRpcs,
  FileRpcs,
  FolderRpcs,
  ImageRpcs,
  LogRpcs,
  ReleaseNotesRpcs,
  ScenarioRpcs,
  SearchRpcs,
  SettingsRpcs,
  StatisticsRpcs,
  UpdaterRpcs,
  UsageRpcs,
).middleware(LogCrashes) {}
