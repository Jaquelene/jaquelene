import {
  type AccountInfo,
  type EffortLevel,
  type ModelInfo,
  query,
  type SDKMessage,
  type SDKUserMessage,
} from "@anthropic-ai/claude-agent-sdk";
import type { HarnessMessage, ToolServer } from "@jaquelene/harness";
import { Effect, Stream } from "effect";
import { ClaudeError } from "./error.ts";
import type { ClaudeOptions } from "./setup.ts";

const toolTimeoutMs = 60 * 60 * 1000;
const efforts: ReadonlySet<string> = new Set<EffortLevel>([
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
]);

export interface SessionSetup {
  readonly instructions: string;
  readonly toolServer: ToolServer | null;
  readonly persists: boolean;
  readonly resume?: string;
}

export interface Session {
  readonly setup: SessionSetup;
  readonly id: () => string | null;
  readonly models: Effect.Effect<ReadonlyArray<ModelInfo>, ClaudeError>;
  readonly account: Effect.Effect<AccountInfo, ClaudeError>;
  readonly contextWindow: Effect.Effect<number, ClaudeError>;
  readonly turn: (
    prompt: HarnessMessage,
    model: string,
    effort: string | null,
  ) => Stream.Stream<SDKMessage, ClaudeError>;
  readonly close: Effect.Effect<void>;
}

const imageTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"] as const;
type ImageType = (typeof imageTypes)[number];
const dataUrl = /^data:([^;,]+);base64,(.*)$/s;

function isImageType(type: string | undefined): type is ImageType {
  return imageTypes.some((known) => known === type);
}

function toImageBlocks(url: string) {
  const [, mediaType, data] = dataUrl.exec(url) ?? [];
  if (!isImageType(mediaType) || !data) return [];
  return [
    { type: "image" as const, source: { type: "base64" as const, media_type: mediaType, data } },
  ];
}

function toContent({ text, images = [] }: HarnessMessage) {
  return images.length === 0
    ? text
    : [{ type: "text" as const, text }, ...images.flatMap(toImageBlocks)];
}

function isEffort(effort: string | null): effort is EffortLevel {
  return effort !== null && efforts.has(effort);
}

function control<A>(run: () => Promise<A>) {
  return Effect.tryPromise({
    try: run,
    catch: (cause) => new ClaudeError({ reason: "Stopped", detail: String(cause) }),
  });
}

function toolOptions(toolServer: ToolServer | null) {
  if (!toolServer) return {};
  const { name, url, headers } = toolServer;
  return {
    mcpServers: { [name]: { type: "http" as const, url, headers, timeout: toolTimeoutMs } },
    allowedTools: [`mcp__${name}`],
  };
}

export function openSession(
  { cwd, env }: ClaudeOptions,
  executable: string,
  setup: SessionSetup,
): Session {
  const pending: SDKUserMessage[] = [];
  let wake = () => {};
  let isEnded = false;
  const input = (async function* () {
    for (;;) {
      const message = pending.shift();
      if (message) yield message;
      else if (isEnded) return;
      else await new Promise<void>((resolve) => (wake = resolve));
    }
  })();

  const session = query({
    prompt: input,
    options: {
      pathToClaudeCodeExecutable: executable,
      cwd,
      env,
      tools: [],
      systemPrompt: setup.instructions,
      settingSources: [],
      strictMcpConfig: true,
      persistSession: setup.persists,
      resume: setup.resume,
      includePartialMessages: true,
      thinking: { type: "adaptive", display: "summarized" },
      ...toolOptions(setup.toolServer),
    },
  });

  let id = setup.resume ?? null;
  let model: string | undefined;
  let effort: EffortLevel | null | undefined;

  const next = Effect.flatMap(
    control(() => session.next()),
    ({ value, done }) => {
      if (done) return Effect.fail(new ClaudeError({ reason: "Stopped" }));
      id = value.session_id ?? id;
      return Effect.succeed(value);
    },
  );

  return {
    setup,
    id: () => id,
    models: control(() => session.supportedModels()),
    account: control(() => session.accountInfo()),
    contextWindow: Effect.map(
      control(() => session.getContextUsage({ detail: "summary" })),
      ({ maxTokens }) => maxTokens,
    ),
    turn: (prompt, nextModel, nextEffort) =>
      Stream.unwrap(
        Effect.gen(function* () {
          if (nextModel !== model) {
            yield* control(() => session.setModel(nextModel));
            model = nextModel;
          }
          const level = isEffort(nextEffort) ? nextEffort : null;
          if (level !== effort) {
            yield* control(() => session.applyFlagSettings({ effortLevel: level }));
            effort = level;
          }
          pending.push({
            type: "user",
            message: { role: "user", content: toContent(prompt) },
            parent_tool_use_id: null,
          });
          wake();
          return Stream.fromEffectRepeat(next).pipe(
            Stream.takeUntil(({ type }) => type === "result"),
          );
        }),
      ),
    close: Effect.sync(() => {
      isEnded = true;
      wake();
      session.close();
    }),
  };
}
