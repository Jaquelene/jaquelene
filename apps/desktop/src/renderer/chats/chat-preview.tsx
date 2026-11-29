import type { ChatMessage } from "#bridge/chats.ts";
import { ComposerForm } from "#renderer/chats/composer-form.tsx";
import { Message } from "#renderer/chats/message.tsx";

const reply = `Open Terminal and use \`du\`:

\`\`\`sh
du -sh ~/Downloads
\`\`\`

- **-s** shows a single total
- **-h** uses *readable* units, like MB or GB`;

function createMessage(role: ChatMessage["role"], text: string): ChatMessage {
  return { id: role, role, status: "complete", thinking: "", text, error: null };
}

const messages = [
  createMessage("user", "How do I check the size of a folder?"),
  createMessage("assistant", reply),
];

function ignore() {}

export function ChatPreview() {
  return (
    <div inert className="flex flex-col gap-6 rounded-xl border border-line p-4">
      {messages.map((message) => (
        <Message key={message.id} message={message} />
      ))}
      <ComposerForm
        placeholder="Reply…"
        text=""
        canSend={false}
        onTextChange={ignore}
        onSend={ignore}
      />
    </div>
  );
}
