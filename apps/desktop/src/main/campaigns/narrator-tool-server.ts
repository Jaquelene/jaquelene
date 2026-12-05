import { Context } from "effect";
import { NarratorToolkit } from "#main/campaigns/narrator-tools.ts";
import { layerToolServer, type ToolServer } from "#main/tools/tool-server.ts";

export class NarratorToolServer extends Context.Service<NarratorToolServer, ToolServer>()(
  "@jaquelene/desktop/NarratorToolServer",
) {
  static readonly layer = layerToolServer(NarratorToolServer, NarratorToolkit);
}
