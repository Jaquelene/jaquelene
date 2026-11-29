import type { ChatMessage } from "#bridge/chats.ts";
import { ComposerForm } from "#renderer/chats/composer-form.tsx";
import { Message } from "#renderer/chats/message.tsx";

const completed = { status: "complete", thinking: "", error: null } as const;

const prompt: ChatMessage = {
  ...completed,
  id: "prompt",
  role: "user",
  text: "How do I check the size of a folder?",
};

const reply: ChatMessage = {
  ...completed,
  id: "reply",
  role: "assistant",
  text: `Open Terminal and use \`du\`:

\`\`\`sh
du -sh ~/Downloads
\`\`\`

- **-s** shows a single total
- **-h** uses *readable* units, like MB or GB`,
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
