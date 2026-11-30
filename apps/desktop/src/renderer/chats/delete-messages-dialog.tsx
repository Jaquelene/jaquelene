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
      renderWarning={(items) => <OtherVersionsWarning messages={messages.slice(-items.length)} />}
    />
  );
}

function OtherVersionsWarning({ messages }: Pick<Props, "messages">) {
  const [count] = useState(
    () => messages.flatMap(({ versionIds }) => versionIds).length - messages.length,
  );

  if (count === 0) return null;
  return ` ${count} other ${count === 1 ? "version" : "versions"} will be deleted too.`;
}
