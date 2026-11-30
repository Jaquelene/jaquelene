import BubbleChatAddIcon from "@hugeicons-pro/core-stroke-rounded/BubbleChatAddIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { useRef } from "react";
import { ChatList } from "#renderer/chats/chat-list.tsx";
import { SearchItem } from "#renderer/command-palette/search-item.tsx";

export function MainSidebar() {
  const newChat = useRef<HTMLAnchorElement>(null);

  return (
    <Nav.Root aria-label="Main">
      <Nav.Item render={<Link ref={newChat} to="/" activeOptions={{ exact: true }} />}>
        <HugeiconsIcon icon={BubbleChatAddIcon} />
        New chat
      </Nav.Item>
      <SearchItem />
      <ChatList focusWhenEmpty={newChat} />
    </Nav.Root>
  );
}
