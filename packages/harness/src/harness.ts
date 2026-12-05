import { Effect } from "effect";

export interface ChatMessage {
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
  readonly messages: ReadonlyArray<ChatMessage>;
}

export interface ChatRequest extends Seed {
  readonly conversation: { readonly id: string; readonly seed: Effect.Effect<Seed> } | null;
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

export interface ChatUsage extends TokenUsage {
  readonly cost: number | null;
}

export interface ToolCall {
  readonly id: string;
  readonly server: string;
  readonly tool: string;
  readonly arguments: string;
}

export type ChatEvent =
  | { readonly _tag: "Text" | "Thinking"; readonly text: string }
  | ({ readonly _tag: "ToolStarted" } & ToolCall)
  | ({
      readonly _tag: "ToolFinished";
      readonly failed: boolean;
      readonly result: unknown;
      readonly tookMs: number | null;
    } & ToolCall)
  | { readonly _tag: "Usage"; readonly usage: ChatUsage };

export interface Opening {
  readonly instructions: string;
  readonly history: ReadonlyArray<ChatMessage>;
}

interface Kept<Session> {
  readonly session: Session;
  readonly instructions: string;
  readonly toolServerUrl: string | null;
  readonly history: ReadonlyArray<ChatMessage>;
}

const maxConversations = 20;

function isSameHistory(a: ReadonlyArray<ChatMessage>, b: ReadonlyArray<ChatMessage>) {
  return (
    a.length === b.length &&
    a.every((message, index) => message.role === b[index]?.role && message.text === b[index].text)
  );
}

export function makeConversations<Session>(close: (session: Session) => Effect.Effect<void>) {
  const kept = new Map<string, Kept<Session>>();

  const take = (id: string) => {
    const conversation = kept.get(id);
    kept.delete(id);
    return conversation;
  };

  const open = <E, R>(
    request: ChatRequest,
    start: (opening: Opening) => Effect.Effect<Session, E, R>,
    isAlive: (session: Session) => boolean = () => true,
  ) =>
    Effect.gen(function* () {
      const { conversation, instructions, toolServer, messages } = request;
      const known = conversation && take(conversation.id);
      if (
        known &&
        isAlive(known.session) &&
        known.instructions === instructions &&
        known.toolServerUrl === (toolServer?.url ?? null) &&
        isSameHistory(known.history, messages.slice(0, -1))
      ) {
        return known.session;
      }
      if (known) yield* close(known.session);
      const seed = conversation ? yield* conversation.seed : request;
      return yield* start({ instructions: seed.instructions, history: seed.messages.slice(0, -1) });
    });

  const release = (request: ChatRequest, session: Session, reply: string | null) =>
    Effect.suspend(() => {
      if (reply === null || !request.conversation) return close(session);
      kept.set(request.conversation.id, {
        session,
        instructions: request.instructions,
        toolServerUrl: request.toolServer?.url ?? null,
        history: [...request.messages, { role: "assistant", text: reply }],
      });
      const [oldest] = kept.keys();
      const evicted = kept.size > maxConversations && oldest ? take(oldest) : undefined;
      return evicted ? close(evicted.session) : Effect.void;
    });

  const closeAll = Effect.suspend(() => {
    const all = [...kept.values()];
    kept.clear();
    return Effect.forEach(all, ({ session }) => close(session), { discard: true });
  });

  return { open, release, closeAll };
}
