import type { Stream } from "effect";

export interface ModelToolCall {
  readonly id: string;
  readonly name: string;
  readonly arguments: string;
}

export interface ModelTool {
  readonly name: string;
  readonly description: string;
  readonly parameters: unknown;
}

export type ModelMessage =
  | { readonly role: "system"; readonly content: string }
  | { readonly role: "user"; readonly content: string; readonly images?: ReadonlyArray<string> }
  | {
      readonly role: "assistant";
      readonly content: string;
      readonly toolCalls?: ReadonlyArray<ModelToolCall>;
    }
  | {
      readonly role: "tool";
      readonly toolCallId: string;
      readonly content: string;
      readonly images?: ReadonlyArray<string>;
    };

export interface ModelRequest {
  readonly model: string;
  readonly effort: string | null;
  readonly sessionId: string | null;
  readonly messages: ReadonlyArray<ModelMessage>;
  readonly tools: ReadonlyArray<ModelTool>;
}

export interface ModelUsage {
  readonly inputTokens: number | null;
  readonly cachedInputTokens: number | null;
  readonly cacheWriteTokens: number | null;
  readonly outputTokens: number | null;
  readonly reasoningTokens: number | null;
  readonly cost: number | null;
}

export type ModelEvent =
  | { readonly _tag: "Text" | "Thinking"; readonly text: string }
  | { readonly _tag: "ToolCall"; readonly call: ModelToolCall }
  | { readonly _tag: "Usage"; readonly usage: ModelUsage }
  | {
      readonly _tag: "Served";
      readonly upstreamProvider: string | null;
      readonly generationId: string | null;
    };

export type Model<E, R = never> = (request: ModelRequest) => Stream.Stream<ModelEvent, E, R>;
