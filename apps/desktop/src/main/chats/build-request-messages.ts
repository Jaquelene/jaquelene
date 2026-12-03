import { getAssetLink } from "#bridge/assets.ts";
import type { ChatContext } from "#main/chats/chat-contexts.ts";
import type { CompactedHistory } from "#main/compaction/compactor.ts";
import type { RequestMessage } from "#main/providers/chat-provider.ts";

const firstPrompt: RequestMessage = { role: "user", content: "Begin." };
const summaryHeading = "A summary of the earlier conversation, which you no longer see in full:";
const recalledIntro =
  "These passages from earlier in the conversation may be relevant. They are context, not part of the message that follows.";

function withImageLinks(content: string, imageIds: ReadonlyArray<string>) {
  const links = imageIds.map((assetId) => `![Attached image](${getAssetLink(assetId)})`);
  return [content, ...links].join("\n\n");
}

function withRecalled(content: string, recalled: string) {
  return `<recalled_passages>\n${recalledIntro}\n\n${recalled}\n</recalled_passages>\n\n${content}`;
}

export function buildRequestMessages(
  { background, replaceLinks }: ChatContext,
  { summary, history }: CompactedHistory,
  recalled: string | null,
  promptImages: ReadonlyArray<string> = [],
): RequestMessage[] {
  const messages = history.map(({ role, text, imageIds }, index): RequestMessage => {
    const content = withImageLinks(replaceLinks(text), imageIds);
    const isPrompt = index === history.length - 1 && role === "user";
    if (!isPrompt) return { role, content };
    return {
      role,
      content: recalled ? withRecalled(content, recalled) : content,
      images: promptImages,
    };
  });

  return [
    ...(background === "" ? [] : [{ role: "system" as const, content: background }]),
    ...(summary ? [{ role: "system" as const, content: `${summaryHeading}\n\n${summary}` }] : []),
    ...(messages[0]?.role === "assistant" ? [firstPrompt] : []),
    ...messages,
  ];
}
