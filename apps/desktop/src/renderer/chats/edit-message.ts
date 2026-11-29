import { toasts } from "@jaquelene/ui/toast";
import type { ChatMessage } from "#bridge/chats.ts";
import { callBackend } from "#renderer/backend/client.ts";

const undoTimeout = 10_000;

let undoToast: string | undefined;

export async function editMessage(chatId: string, message: ChatMessage, newText: string) {
  const save = (text: string) =>
    callBackend((backend) => backend.EditMessage({ chatId, messageId: message.id, text }));

  await save(newText);
  if (undoToast) toasts.close(undoToast);

  const toast = toasts.add({
    title: "Message edited",
    timeout: undoTimeout,
    actionProps: {
      children: "Undo",
      onClick: () =>
        void save(message.text).then(
          () => toasts.close(toast),
          () => toasts.add({ title: "Couldn’t undo the edit" }),
        ),
    },
  });
  undoToast = toast;
}
