import { defineSetting } from "@jaquelene/settings";
import { Schema } from "effect";
import { byChatKind } from "#bridge/chats.ts";

export const ChatFont = Schema.Literals(["serif", "sans", "mono"]);
export type ChatFont = typeof ChatFont.Type;

export const ChatTextSize = Schema.Literals(["smaller", "small", "default", "large", "larger"]);
export type ChatTextSize = typeof ChatTextSize.Type;

export const defaultChatText: { readonly font: ChatFont; readonly textSize: ChatTextSize } = {
  font: "serif",
  textSize: "default",
};

export const InterfaceSize = Schema.Literals([
  "80",
  "90",
  "100",
  "110",
  "120",
  "130",
  "150",
  "175",
  "200",
]);
export type InterfaceSize = typeof InterfaceSize.Type;

export const displaySettings = {
  interfaceSize: defineSetting({
    key: "appearance.interfaceSize",
    schema: InterfaceSize,
    default: "100",
  }),
  pointerCursors: defineSetting({
    key: "appearance.pointerCursors",
    schema: Schema.Boolean,
    default: false,
  }),
  assistantFont: defineSetting({
    key: "assistant.font",
    schema: ChatFont,
    default: defaultChatText.font,
  }),
  assistantTextSize: defineSetting({
    key: "assistant.textSize",
    schema: ChatTextSize,
    default: defaultChatText.textSize,
  }),
  showThinking: byChatKind((kind) =>
    defineSetting({ key: `${kind}.showThinking`, schema: Schema.Boolean, default: true }),
  ),
};
