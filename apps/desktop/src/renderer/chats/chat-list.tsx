import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { chats } from "#renderer/chats/chats.ts";
import { useStore } from "#renderer/store.ts";

export function ChatList() {
  const list = useStore(chats);
  if (!list?.length) return null;

  return (
    <Nav.Group>
      <Nav.GroupLabel>Chats</Nav.GroupLabel>
      {list.map(({ id, title }) => (
        <Nav.Item key={id} render={<Link to="/chats/$chatId" params={{ chatId: id }} />}>
          <span className="truncate">{title}</span>
        </Nav.Item>
      ))}
    </Nav.Group>
  );
}
