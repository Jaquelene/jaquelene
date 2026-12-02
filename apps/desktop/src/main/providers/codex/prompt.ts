import type { ChatRequest } from "@jaquelene/codex/client";
import type { RequestMessage } from "#main/providers/chat-provider.ts";

const speakers = { user: "User", assistant: "Assistant" } as const;

const transcriptIntro =
  "Below is the conversation so far. Write only the assistant's next reply to the last user message.";

type Turn = RequestMessage & { readonly role: keyof typeof speakers };

function isTurn(message: RequestMessage): message is Turn {
  return message.role !== "system";
}

export function toPrompt(
  messages: ReadonlyArray<RequestMessage>,
): Pick<ChatRequest, "instructions" | "prompt"> {
  const instructions = messages
    .filter(({ role }) => role === "system")
    .map(({ content }) => content)
    .join("\n\n");
  const turns = messages.filter(isTurn);
  const [only] = turns;
  const prompt =
    turns.length === 1 && only
      ? only.content
      : [
          transcriptIntro,
          ...turns.map(({ role, content }) => `${speakers[role]}:\n${content}`),
        ].join("\n\n");
  return { instructions, prompt };
}
