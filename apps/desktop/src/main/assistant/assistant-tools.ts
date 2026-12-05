import { Effect } from "effect";
import { AssistantToolServer } from "#main/assistant/assistant-tool-server.ts";
import { AssistantToolkit } from "#main/assistant/assistant-toolkit.ts";
import type { ChatTools } from "#main/chats/chat-briefs.ts";
import { Approvals } from "#main/tools/approvals.ts";
import { makeToolkitTools } from "#main/tools/toolkit-tools.ts";

export const makeAssistantTools = Effect.gen(function* () {
  const toolkit = yield* AssistantToolkit;
  const tools: ChatTools = {
    ...makeToolkitTools({
      tools: toolkit.tools,
      handle: (name, input) => toolkit.handle(name as keyof typeof toolkit.tools, input),
    }),
    server: yield* AssistantToolServer,
    approvals: yield* Approvals,
  };
  return tools;
});
