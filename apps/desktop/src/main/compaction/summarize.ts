import { randomUUID } from "node:crypto";
import { Effect, Stream } from "effect";
import type { ChatMessage } from "#bridge/chats.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import { formatTranscript } from "#main/chats/format-transcript.ts";
import type { ChatProvider, ReplyError, ReplyEvent } from "#main/providers/chat-provider.ts";

const wordsPerToken = 0.75;

export interface SummaryRequest {
  readonly provider: ChatProvider;
  readonly choice: ModelChoice;
  readonly chatId: string;
  readonly instructions: string;
  readonly setup: string;
  readonly previous: string | null;
  readonly messages: ReadonlyArray<ChatMessage>;
  readonly maxTokens: number;
  readonly replaceLinks: (text: string) => string;
}

function tagged(tag: string, text: string) {
  return `<${tag}>\n${text}\n</${tag}>`;
}

function buildPrompt({ setup, previous, messages, maxTokens, replaceLinks }: SummaryRequest) {
  const transcript = formatTranscript(messages, replaceLinks);
  const words = Math.round(maxTokens * wordsPerToken);
  const task = previous
    ? `Rewrite the summary so it also covers the transcript that follows it, in at most ${words} words.`
    : `Summarize the transcript in at most ${words} words.`;
  return [
    ...(setup === "" ? [] : [tagged("setup", setup)]),
    ...(previous ? [tagged("summary", previous)] : []),
    tagged("transcript", transcript),
    `${task} The assistant still sees the setup, so leave out what it already says unless the conversation changed it. Reply with the summary only.`,
  ].join("\n\n");
}

export function summarize(request: SummaryRequest): Effect.Effect<string, ReplyError> {
  const { provider, choice, chatId, instructions } = request;
  const events: Stream.Stream<ReplyEvent, ReplyError> = provider.reply({
    purpose: "compaction",
    chatId,
    messageId: randomUUID(),
    model: choice.model,
    effort: choice.effort,
    messages: [
      { role: "system", content: instructions },
      { role: "user", content: buildPrompt(request) },
    ],
  });
  return events.pipe(
    Stream.runFold(
      () => "",
      (text, event) => (event._tag === "Text" ? text + event.text : text),
    ),
    Effect.map((text) => text.trim()),
  );
}
