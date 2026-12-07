import { useState } from "react";
import { parseMarkdown } from "./complete-formatting.ts";
import { readPlainText } from "./plain-text.ts";
import { createParser } from "./syntax.ts";

export function useParsedMarkdown(text: string, isUnfinished: boolean) {
  const [parse] = useState(createParser);
  return parseMarkdown(text, isUnfinished, parse);
}

export function usePlainText(text: string, isUnfinished: boolean) {
  return readPlainText(useParsedMarkdown(text, isUnfinished));
}
