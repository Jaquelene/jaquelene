import type { ChatBrief } from "#main/chats/chat-briefs.ts";
import { formatKnowledge } from "#main/chats/message-knowledge.ts";
import type { CompactedHistory } from "#main/compaction/compactor.ts";
import type { RequestMessage } from "#main/providers/chat-provider.ts";

const firstPrompt: RequestMessage = { role: "user", content: "Begin." };
const summaryHeading = "A summary of the earlier conversation, which you no longer see in full:";
const recalledIntro =
  "These passages from earlier in the conversation may be relevant. They are context, not part of the message that follows.";

function withRecalled(content: string, recalled: string) {
  return `<recalled_passages>\n${recalledIntro}\n\n${recalled}\n</recalled_passages>\n\n${content}`;
}

export function buildRequestMessages(
  { instructions, replaceLinks }: ChatBrief,
  { summary, history }: CompactedHistory,
  recalled: string | null,
): RequestMessage[] {
  const messages = history.flatMap(({ role, text, knowledge }, index): RequestMessage[] => {
    const attached = formatKnowledge(knowledge, replaceLinks);
    const content = replaceLinks(text);
    if (role === "assistant") {
      return [
        ...(attached === "" ? [] : [{ role: "user" as const, content: attached }]),
        { role, content },
      ];
    }
    const prompt = attached === "" ? content : `${attached}\n\n${content}`;
    const isPrompt = index === history.length - 1;
    return [{ role, content: recalled && isPrompt ? withRecalled(prompt, recalled) : prompt }];
  });

  return [
    ...(instructions === "" ? [] : [{ role: "system" as const, content: instructions }]),
    ...(summary ? [{ role: "system" as const, content: `${summaryHeading}\n\n${summary}` }] : []),
    ...(messages[0]?.role === "assistant" ? [firstPrompt] : []),
    ...messages,
  ];
}
