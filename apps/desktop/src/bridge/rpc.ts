import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { OpenRouterRpcs } from "#bridge/openrouter.ts";
import { ReleaseNotesRpcs } from "#bridge/release-notes.ts";
import { ThemeRpcs } from "#bridge/theme.ts";
import { UpdaterRpcs } from "#bridge/updater.ts";

export class BackendRpcs extends RpcGroup.make(Rpc.make("Greet", { success: Schema.String })).merge(
  OpenRouterRpcs,
  ReleaseNotesRpcs,
  ThemeRpcs,
  UpdaterRpcs,
) {}
