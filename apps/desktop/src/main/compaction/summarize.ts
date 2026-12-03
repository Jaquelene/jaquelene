import { Effect, Stream } from "effect";
import type { ChatMessage } from "#bridge/chats.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import type { ChatProvider, ReplyError } from "#main/providers/chat-provider.ts";

export const defaultSummaryPrompt = `You compress the earlier part of a conversation between a user and an AI assistant, so the assistant can continue it without the full transcript. Your summary replaces that transcript.

Keep every fact, decision, name, number, preference, open question and commitment the rest of the conversation may rely on. Drop pleasantries and repetition. Never invent or guess. Write in the transcript's language.`;

const roleLabels: Record<ChatMessage["role"], string> = { user: "USER", assistant: "ASSISTANT" };
const wordsPerToken = 0.75;

export interface SummaryRequest {
  readonly provider: ChatProvider;
  readonly choice: ModelChoice;
  readonly chatId: string;
  readonly messageId: string;
  readonly instructions: string;
  readonly background: string;
  readonly previous: string | null;
  readonly messages: ReadonlyArray<ChatMessage>;
  readonly maxTokens: number;
  readonly replaceLinks: (text: string) => string;
}

function tagged(tag: string, text: string) {
  return `<${tag}>\n${text}\n</${tag}>`;
}

function buildPrompt({ background, previous, messages, maxTokens, replaceLinks }: SummaryRequest) {
  const transcript = messages
    .map(({ role, text }) => `${roleLabels[role]}: ${replaceLinks(text).trim()}`)
    .join("\n\n");
  const words = Math.round(maxTokens * wordsPerToken);
  const task = previous
    ? `Rewrite the summary so it also covers the transcript that follows it, in at most ${words} words.`
    : `Summarize the transcript in at most ${words} words.`;
  return [
    ...(background === "" ? [] : [tagged("setup", background)]),
    ...(previous ? [tagged("summary", previous)] : []),
    tagged("transcript", transcript),
    `${task} The assistant still sees the setup, so leave out what it already says unless the conversation changed it. Reply with the summary only.`,
  ].join("\n\n");
}

export function summarize(request: SummaryRequest): Effect.Effect<string, ReplyError> {
  const { provider, choice, chatId, messageId, instructions } = request;
  return provider
    .reply({
      chatId,
      messageId,
      model: choice.model,
      effort: choice.effort,
      messages: [
        { role: "system", content: instructions },
        { role: "user", content: buildPrompt(request) },
      ],
      tools: null,
    })
    .pipe(
      Stream.runFold(
        () => "",
        (text, event) => (event._tag === "Text" ? text + event.text : text),
      ),
      Effect.map((text) => text.trim()),
    );
}
