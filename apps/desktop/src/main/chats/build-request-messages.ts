import { getAssetLink } from "#bridge/assets.ts";
import { imageLabel } from "#bridge/chats.ts";
import type { ChatBrief } from "#main/chats/chat-briefs.ts";
import { formatKnowledge } from "#main/chats/message-knowledge.ts";
import type { CompactedHistory } from "#main/compaction/compactor.ts";
import type { RequestMessage } from "#main/providers/chat-provider.ts";

const firstPrompt: RequestMessage = { role: "user", content: "Begin." };
const summaryHeading = "A summary of the earlier conversation, which you no longer see in full:";
const recalledIntro =
  "These passages from earlier in the conversation may be relevant. They are context, not part of the message that follows.";

function withImageLinks(content: string, imageIds: ReadonlyArray<string>) {
  const links = imageIds.map(
    (assetId, index) => `![${imageLabel(index)}](${getAssetLink(assetId)})`,
  );
  return [content, ...links].filter((part) => part !== "").join("\n\n");
}

function withRecalled(content: string, recalled: string) {
  return `<recalled_passages>\n${recalledIntro}\n\n${recalled}\n</recalled_passages>\n\n${content}`;
}

export function buildRequestMessages(
  { instructions, replaceLinks }: ChatBrief,
  { summary, history }: CompactedHistory,
  recalled: string | null,
  promptImages: ReadonlyArray<string> = [],
): RequestMessage[] {
  const messages = history.flatMap(
    ({ role, text, imageIds, knowledge }, index): RequestMessage[] => {
      const attached = formatKnowledge(knowledge, replaceLinks);
      const content = withImageLinks(replaceLinks(text), imageIds);
      if (role === "assistant") {
        return [
          ...(attached === "" ? [] : [{ role: "user" as const, content: attached }]),
          { role, content },
        ];
      }
      const prompt = attached === "" ? content : `${attached}\n\n${content}`;
      if (index !== history.length - 1) return [{ role, content: prompt }];
      return [
        {
          role,
          content: recalled ? withRecalled(prompt, recalled) : prompt,
          images: promptImages,
        },
      ];
    },
  );

  return [
    ...(instructions === "" ? [] : [{ role: "system" as const, content: instructions }]),
    ...(summary
      ? [{ role: "system" as const, content: `${summaryHeading}\n\n${replaceLinks(summary)}` }]
      : []),
    ...(messages[0]?.role === "assistant" ? [firstPrompt] : []),
    ...messages,
  ];
}
