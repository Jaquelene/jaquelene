import { callBackend } from "#renderer/backend/client.ts";
import { DeleteDialog } from "#renderer/items/delete-dialog.tsx";
import type { DeletePrompt } from "#renderer/items/delete-prompt.ts";

interface Props {
  chatId: string;
  deletePrompt: DeletePrompt;
}

export function DeleteMessagesDialog({ chatId, deletePrompt }: Props) {
  return (
    <DeleteDialog
      deletePrompt={deletePrompt}
      onDelete={(ids) =>
        callBackend((backend) =>
          backend.DeleteMessages({ chatId, firstId: ids[0], lastId: ids[ids.length - 1] }),
        )
      }
      renderWarning={(items) =>
        items.length > 1 && " You’ll delete this message and everything after it."
      }
    />
  );
}
