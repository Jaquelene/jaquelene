import { Schema } from "effect";
import { type ComponentProps, createContext, use } from "react";

export const ChatFont = Schema.Literals(["serif", "sans", "mono"]);
export type ChatFont = typeof ChatFont.Type;

export const ChatTextSize = Schema.Literals(["smaller", "small", "default", "large", "larger"]);
export type ChatTextSize = typeof ChatTextSize.Type;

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

export const defaultChatText = {
  font: "serif",
  textSize: "default",
} satisfies Pick<ChatDisplay, "font" | "textSize">;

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
