import { Effect, Option } from "effect";

export interface HarnessMessage {
  readonly role: "user" | "assistant";
  readonly text: string;
  readonly images?: ReadonlyArray<string>;
}

export interface ToolServer {
  readonly name: string;
  readonly url: string;
  readonly headers: Readonly<Record<string, string>>;
}

export interface Seed {
  readonly instructions: string;
  readonly messages: ReadonlyArray<HarnessMessage>;
}

export interface Resume {
  readonly session: string;
  readonly drop: number;
}

export interface HarnessRequest extends Seed {
  readonly conversation: {
    readonly id: string;
    readonly resume: Resume | null;
    readonly seed: Effect.Effect<Seed>;
  } | null;
  readonly model: string;
  readonly effort: string | null;
  readonly toolServer: ToolServer | null;
}

export interface TokenUsage {
  readonly inputTokens: number;
  readonly cachedInputTokens: number;
  readonly cacheWriteTokens: number;
  readonly outputTokens: number;
  readonly reasoningTokens: number;
}

export interface HarnessUsage extends TokenUsage {
  readonly cost: number | null;
}

export interface ToolCall {
  readonly id: string;
  readonly server: string;
  readonly tool: string;
  readonly arguments: string;
}

export type HarnessEvent =
  | { readonly _tag: "Text" | "Thinking"; readonly text: string }
  | ({ readonly _tag: "ToolStarted" } & ToolCall)
  | ({
      readonly _tag: "ToolFinished";
      readonly failed: boolean;
      readonly result: unknown;
      readonly tookMs: number | null;
    } & ToolCall)
  | { readonly _tag: "Usage"; readonly usage: HarnessUsage }
  | { readonly _tag: "Saved"; readonly session: string }
  | { readonly _tag: "ContextWindow"; readonly tokens: number };

export interface Opening {
  readonly instructions: string;
  readonly history: ReadonlyArray<HarnessMessage>;
}

interface Sessions<Session> {
  readonly idOf: (session: Session) => string | null;
  readonly close: (session: Session) => Effect.Effect<void>;
  readonly remove: (id: string) => Effect.Effect<void>;
}

interface Openers<Session, E, R> {
  readonly start: (opening: Opening) => Effect.Effect<Session, E, R>;
  readonly resume: (resume: Resume) => Effect.Effect<Session, E, R>;
  readonly isAlive?: (session: Session) => boolean;
}

const maxLiveSessions = 20;

export function makeConversations<Session>({ idOf, close, remove }: Sessions<Session>) {
  const live = new Map<string, Session>();

  const take = (id: string) => {
    const session = live.get(id);
    live.delete(id);
    return session;
  };

  const open = <E, R>(
    request: HarnessRequest,
    { start, resume, isAlive = () => true }: Openers<Session, E, R>,
  ) =>
    Effect.gen(function* () {
      const { conversation } = request;
      const saved = conversation?.resume;
      if (saved) {
        const kept = take(saved.session);
        if (kept && saved.drop === 0 && isAlive(kept)) return kept;
        if (kept) yield* close(kept);
        const resumed = yield* Effect.option(resume(saved));
        if (Option.isSome(resumed)) return resumed.value;
        yield* remove(saved.session);
      }
      const seed = conversation ? yield* conversation.seed : request;
      return yield* start({ instructions: seed.instructions, history: seed.messages.slice(0, -1) });
    });

  const release = (request: HarnessRequest, session: Session, isComplete: boolean) =>
    Effect.suspend(() => {
      const id = idOf(session);
      if (!request.conversation || !id) return close(session);
      if (!isComplete) return Effect.andThen(close(session), remove(id));
      live.set(id, session);
      const [oldest] = live.keys();
      const evicted = live.size > maxLiveSessions && oldest ? take(oldest) : undefined;
      return evicted ? close(evicted) : Effect.void;
    });

  const forget = (id: string) =>
    Effect.suspend(() => {
      const kept = take(id);
      return Effect.andThen(kept ? close(kept) : Effect.void, remove(id));
    });

  const closeAll = Effect.suspend(() => {
    const all = [...live.values()];
    live.clear();
    return Effect.forEach(all, close, { discard: true });
  });

  return { open, release, forget, closeAll };
}
