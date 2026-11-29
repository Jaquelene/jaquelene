import type { ChatMessage } from "#bridge/chats.ts";
import { ComposerForm } from "#renderer/chats/composer-form.tsx";
import { Message } from "#renderer/chats/message.tsx";

const completed = { status: "complete", thinking: "", error: null } as const;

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

export function ChatPreview() {
  return (
    <div inert className="flex flex-col gap-6 rounded-xl border border-line p-4">
      <Message message={prompt} />
      <Message message={reply} />
      <ComposerForm placeholder="Reply…" />
    </div>
  );
}
