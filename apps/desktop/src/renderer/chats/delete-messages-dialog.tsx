import { useState } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { DeleteDialog } from "#renderer/items/delete-dialog.tsx";
import type { DeletePrompt } from "#renderer/items/delete-prompt.ts";

interface Props {
  chatId: string;
  messages: readonly ChatMessage[];
  deletePrompt: DeletePrompt;
}

export function DeleteMessagesDialog({ chatId, messages, deletePrompt }: Props) {
  return (
    <DeleteDialog
      deletePrompt={deletePrompt}
      onDelete={(ids) =>
        callBackend((backend) =>
          backend.DeleteMessages({ chatId, firstId: ids[0], lastId: ids[ids.length - 1] }),
        )
      }
      renderWarning={(items) => <VersionsWarning messages={messages.slice(-items.length)} />}
    />
  );
}

function VersionsWarning({ messages }: Pick<Props, "messages">) {
  const [replies] = useState(() => messages.filter(({ role }) => role === "assistant"));

  if (replies.every(({ versionIds }) => versionIds.length === 1)) return null;
  return ` You’ll lose every version of ${replies.length === 1 ? "the" : "each"} reply.`;
}
