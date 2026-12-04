import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { NodeHttpServer } from "@effect/platform-node";
import { Context, Effect, Layer } from "effect";
import { McpProtocol, McpSchema, McpServer } from "effect/ai";
import { HttpRouter, HttpServer, HttpServerRequest, HttpServerResponse } from "effect/http";
import { app } from "electron";
import { AssistantToolkit } from "#main/assistant/assistant-toolkit.ts";
import type { ToolServer } from "#main/providers/chat-provider.ts";
import { toMcpContent } from "#main/tools/model-output.ts";
import { ToolCaller } from "#main/tools/tool-caller.ts";

const path = "/mcp";
const tokenBytes = 32;
const chatHeader = "x-jaquelene-chat";

const content = Object.fromEntries(
  Object.values(AssistantToolkit.tools).flatMap(({ name, toModelOutput }) =>
    toModelOutput ? [[name, (success: unknown) => toMcpContent(toModelOutput(success))]] : [],
  ),
);

const IdentifyCaller = McpServer.middleware<{ provides: ToolCaller }>()((effect, { headers }) => {
  const chatId = headers[chatHeader];
  return chatId
    ? Effect.provideService(effect, ToolCaller, { chatId })
    : Effect.fail(new McpSchema.InvalidRequest({ message: "Missing the chat header." }));
});

export class AssistantToolServer extends Context.Service<AssistantToolServer, ToolServer>()(
  "@jaquelene/desktop/AssistantToolServer",
) {
  static readonly layer = Layer.unwrap(
    Effect.sync(() => {
      const authorization = `Bearer ${randomBytes(tokenBytes).toString("hex")}`;

      const endpoint = McpServer.layerHttp({
        name: "Jaquelene",
        version: app.getVersion(),
        path,
        protocols: [McpProtocol.v2025_11_25, McpProtocol.v2025_06_18, McpProtocol.v2025_03_26],
        registrations: McpServer.toolkit(AssistantToolkit, { content }).pipe(
          Layer.provide(IdentifyCaller.layer),
        ),
      });

      const serve = HttpRouter.serve(endpoint, {
        disableLogger: true,
        disableListenLog: true,
        middleware: (handle) =>
          Effect.flatMap(HttpServerRequest.HttpServerRequest, (request) =>
            request.headers.authorization === authorization
              ? handle
              : Effect.succeed(HttpServerResponse.empty({ status: 401 })),
          ),
      });

      const address = Layer.effect(AssistantToolServer)(
        HttpServer.addressFormattedWith((url) =>
          Effect.succeed({
            url: url + path,
            headersFor: (chatId) => ({ Authorization: authorization, [chatHeader]: chatId }),
          }),
        ),
      );

      return Layer.merge(serve, address).pipe(
        Layer.provide(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 })),
      );
    }),
  );
}
