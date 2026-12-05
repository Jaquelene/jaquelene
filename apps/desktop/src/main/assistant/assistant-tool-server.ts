import { Context } from "effect";
import { AssistantToolkit } from "#main/assistant/assistant-toolkit.ts";
import { layerToolServer, type ToolServer } from "#main/tools/tool-server.ts";

export class AssistantToolServer extends Context.Service<AssistantToolServer, ToolServer>()(
  "@jaquelene/desktop/AssistantToolServer",
) {
  static readonly layer = layerToolServer(AssistantToolServer, AssistantToolkit);
}
