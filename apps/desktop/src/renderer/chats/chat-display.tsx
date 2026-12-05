import { type ComponentProps, createContext, use } from "react";
import type { ChatFont, ChatTextSize } from "#bridge/display.ts";

export const chatFontLabels: Record<ChatFont, string> = {
  serif: "Serif",
  sans: "Sans",
  mono: "Mono",
};

export const chatTextSizeLabels: Record<ChatTextSize, string> = {
  smaller: "Smaller",
  small: "Small",
  default: "Default",
  large: "Large",
  larger: "Larger",
};

export interface ChatDisplay {
  font: ChatFont;
  textSize: ChatTextSize;
  showThinking: boolean;
}

const ChatDisplayContext = createContext<ChatDisplay | null>(null);

export function useChatDisplay() {
  const display = use(ChatDisplayContext);
  if (!display) throw new Error("Chats must be rendered inside ChatDisplayScope");
  return display;
}

interface Props extends ComponentProps<"div"> {
  display: ChatDisplay;
}

export function ChatDisplayScope({ display, ...props }: Props) {
  return (
    <ChatDisplayContext value={display}>
      <div
        {...props}
        data-chat-scope=""
        data-chat-font={display.font}
        data-chat-text-size={display.textSize}
      />
    </ChatDisplayContext>
  );
}
