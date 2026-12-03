import { Context } from "effect";

export class ToolCaller extends Context.Service<ToolCaller, { readonly chatId: string }>()(
  "@jaquelene/desktop/ToolCaller",
) {}
