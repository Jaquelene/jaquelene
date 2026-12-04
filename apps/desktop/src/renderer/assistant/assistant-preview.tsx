import type { ChatMessage } from "#bridge/chats.ts";
import { useAssistantDisplay } from "#renderer/assistant/assistant-display.ts";
import { ChatDisplayScope } from "#renderer/chats/chat-display.tsx";
import { Composer } from "#renderer/chats/composer/index.ts";
import { createDraft } from "#renderer/chats/drafts.ts";
import { MessageComposer } from "#renderer/chats/message-composer/index.ts";
import { Message } from "#renderer/chats/message/index.ts";
import { useModelSelection } from "#renderer/models/model-choice.ts";

const completed = {
  versionIds: [],
  status: "complete",
  steps: [],
  imageIds: [],
  error: null,
  createdAt: 0,
  endedAt: null,
  waitedMs: 0,
  knowledge: [],
  reusedKnowledge: [],
} as const;

const prompt: ChatMessage = {
  ...completed,
  id: "prompt",
  role: "user",
  text: "Can you make my opening hit harder?",
};

const reply: ChatMessage = {
  ...completed,
  id: "reply",
  role: "assistant",
  text: `Start in the middle of the action, and save the backstory for later:

> The knock comes again, *slower this time*, and the candle goes out.

This drops the reader into the scene **before** they know who is knocking.`,
};

const draft = createDraft();

export function AssistantPreview() {
  const modelSelection = useModelSelection("assistant");
  const display = useAssistantDisplay();

  return (
    <ChatDisplayScope display={display} inert className="rounded-xl border border-line p-4">
      <div className="mx-chat-gutter">
        <Message.Root message={prompt}>
          <Message.Prompt />
        </Message.Root>
        <Message.Root message={reply}>
          <Message.Reply />
        </Message.Root>
      </div>
      <MessageComposer.Root draft={draft} modelSelection={modelSelection}>
        <Composer.Form>
          <MessageComposer.Editor />
          <Composer.Actions>
            <MessageComposer.ModelPicker />
            <MessageComposer.Send />
          </Composer.Actions>
        </Composer.Form>
      </MessageComposer.Root>
    </ChatDisplayScope>
  );
}
