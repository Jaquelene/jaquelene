import { Effect, type Schema } from "effect";
import type { ChatKind } from "#bridge/chats.ts";
import { makeSettingsFile, type SettingsFile } from "#main/storage/settings-file.ts";

export type ChatKindSettings<Settings> = Readonly<Record<ChatKind, SettingsFile<Settings>>>;

export const makeChatKindSettings = <Settings extends object>(
  name: string,
  schema: Schema.Codec<Settings>,
  defaults: Settings,
  noun: string,
): Effect.Effect<ChatKindSettings<Settings>> =>
  Effect.all({
    campaign: makeSettingsFile(`campaign-${name}`, schema, defaults, `campaign ${noun}`),
    assistant: makeSettingsFile(`assistant-${name}`, schema, defaults, `assistant ${noun}`),
  });
