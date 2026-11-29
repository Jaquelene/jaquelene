export function getDeleteLabel(count: number) {
  return count === 1 ? "Delete chat" : `Delete ${count} chats`;
}
