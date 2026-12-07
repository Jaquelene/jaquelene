import { useState } from "react";
import { completeFormatting } from "./complete-formatting.ts";
import { readPlainText } from "./plain-text.ts";
import { createParser } from "./syntax.ts";

export function useParsedMarkdown(text: string, isUnfinished: boolean) {
  const [parse] = useState(createParser);
  const shown = isUnfinished ? completeFormatting(text, parse) : text;
  return { text: shown, tree: parse(shown) };
}

export function usePlainText(text: string, isUnfinished: boolean) {
  const parsed = useParsedMarkdown(text, isUnfinished);
  return readPlainText(parsed.tree, parsed.text);
}
