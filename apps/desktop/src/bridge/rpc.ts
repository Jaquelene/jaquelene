import { ChatRpcs } from "#bridge/chats.ts";
import { OpenRouterRpcs } from "#bridge/openrouter.ts";
import { ProviderRpcs } from "#bridge/providers.ts";
import { ReleaseNotesRpcs } from "#bridge/release-notes.ts";
import { UpdaterRpcs } from "#bridge/updater.ts";

export class BackendRpcs extends OpenRouterRpcs.merge(
  ProviderRpcs,
  ChatRpcs,
  ReleaseNotesRpcs,
  UpdaterRpcs,
) {}
