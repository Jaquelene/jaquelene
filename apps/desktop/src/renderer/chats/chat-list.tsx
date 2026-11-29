import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { callBackend } from "#renderer/backend/client.ts";
import { chats } from "#renderer/chats/chats.ts";
import { createDeleteDialog, DeleteDialog } from "#renderer/selectable-list/delete-dialog.tsx";
import { SelectableList } from "#renderer/selectable-list/selectable-list.tsx";
import { useStore } from "#renderer/store.ts";

const deleteDialog = createDeleteDialog();

function renderLink(chatId: string) {
  return <Link to="/chats/$chatId" params={{ chatId }} />;
}

export function ChatList() {
  const navigate = useNavigate();
  const openChatId = useParams({ strict: false, select: ({ chatId }) => chatId });
  const items = (useStore(chats) ?? []).map(({ id, title }) => ({ id, name: title }));

  async function deleteChats(chatIds: string[]) {
    if (openChatId !== undefined && chatIds.includes(openChatId)) {
      await navigate({ to: "/", replace: true });
    }
    await callBackend((backend) => backend.DeleteChats({ chatIds }));
  }

  return (
    <>
      <SelectableList
        label="Chats"
        showsLabel
        noun="chat"
        items={items}
        openId={openChatId}
        renderLink={renderLink}
        onDelete={(targets) => deleteDialog.openWithPayload(targets)}
      />
      <DeleteDialog handle={deleteDialog} noun="chat" onDelete={deleteChats} />
    </>
  );
}
