import { toasts } from "@jaquelene/ui/toast";
import type { ChatMessage } from "#bridge/chats.ts";
import { callBackend } from "#renderer/backend/client.ts";

const undoToast = "undo-edit";
const undoTimeout = 10_000;

export async function editMessage(
  chatId: string,
  { id: messageId, text: oldText }: ChatMessage,
  newText: string,
) {
  const save = (text: string) =>
    callBackend((backend) => backend.EditMessage({ chatId, messageId, text }));

  await save(newText);
  toasts.add({
    id: undoToast,
    title: "Message edited",
    timeout: undoTimeout,
    actionProps: {
      children: "Undo",
      onClick: () =>
        void save(oldText).then(
          () => toasts.close(undoToast),
          () => toasts.add({ title: "Couldn’t undo the edit" }),
        ),
    },
  });
}
