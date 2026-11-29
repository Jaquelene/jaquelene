import Books02Icon from "@hugeicons-pro/core-stroke-rounded/Books02Icon";
import BubbleChatAddIcon from "@hugeicons-pro/core-stroke-rounded/BubbleChatAddIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { ChatList } from "#renderer/chats/chat-list.tsx";

export function MainSidebar() {
  return (
    <Nav.Root aria-label="Main">
      <Nav.Item render={<Link to="/" activeOptions={{ exact: true }} />}>
        <HugeiconsIcon icon={BubbleChatAddIcon} />
        New chat
      </Nav.Item>
      <Nav.Item render={<Link to="/library" />}>
        <HugeiconsIcon icon={Books02Icon} />
        Library
      </Nav.Item>
      <ChatList />
    </Nav.Root>
  );
}
