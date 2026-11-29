import { Schema } from "effect";
import { useInsertionEffect } from "react";
import { createPreference } from "#renderer/preferences/preference.ts";
import { useStore } from "#renderer/store.ts";

export const ChatFont = Schema.Literals(["serif", "sans", "mono"]);
export type ChatFont = typeof ChatFont.Type;

export const ChatTextSize = Schema.Literals(["smaller", "small", "default", "large", "larger"]);
export type ChatTextSize = typeof ChatTextSize.Type;

export const chatFont = createPreference("appearance.chatFont", ChatFont, "serif");
export const chatTextSize = createPreference("appearance.chatTextSize", ChatTextSize, "default");

export function useApplyChatTextStyle() {
  const font = useStore(chatFont);
  const textSize = useStore(chatTextSize);

  useInsertionEffect(() => {
    const { dataset } = document.documentElement;
    dataset.chatFont = font;
    dataset.chatTextSize = textSize;
  }, [font, textSize]);
}
