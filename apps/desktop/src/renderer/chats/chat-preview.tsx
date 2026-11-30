import type { ChatMessage } from "#bridge/chats.ts";
import { Composer } from "#renderer/chats/composer.tsx";
import { messageGap } from "#renderer/chats/message-gap.ts";
import { Message } from "#renderer/chats/message.tsx";
import { useModelSelection } from "#renderer/models/model-choice.ts";
import { createStore } from "#renderer/store.ts";

const completed = { versionIds: [], status: "complete", thinking: "", error: null } as const;

const prompt: ChatMessage = {
  ...completed,
  id: "prompt",
  role: "user",
  text: "*I shake the rain from my coat and step up to the bar.* “Got a room for the night?”",
};

const reply: ChatMessage = {
  ...completed,
  id: "reply",
  role: "assistant",
  text: `*The innkeeper looks up from her ledger and eyes the mud on your boots.*

“One left, top of the stairs. It’s warm, and it’s dry.”

*She slides a brass key across the bar, but keeps one finger on it.*

“If something knocks tonight, **don’t answer**. It’s never a guest.”`,
};

const draft = createStore("");

export function ChatPreview() {
  const modelSelection = useModelSelection();

  return (
    <div
      inert
      className="flex flex-col rounded-xl border border-line p-4"
      style={{ gap: messageGap }}
    >
      <Message message={prompt} />
      <Message message={reply} />
      <Composer draft={draft} modelSelection={modelSelection} />
    </div>
  );
}
