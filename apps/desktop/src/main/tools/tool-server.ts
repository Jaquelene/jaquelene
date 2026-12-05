import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { NodeHttpServer } from "@effect/platform-node";
import { type Context, Effect, Layer } from "effect";
import { McpProtocol, McpSchema, McpServer, Tool, type Toolkit } from "effect/ai";
import { HttpRouter, HttpServer, HttpServerRequest, HttpServerResponse } from "effect/http";
import { app } from "electron";
import { toMcpContent } from "#main/tools/model-output.ts";
import { ToolCaller } from "#main/tools/tool-caller.ts";

const path = "/mcp";
const tokenBytes = 32;
const chatHeader = "x-jaquelene-chat";

export interface ToolDefinition {
  readonly name: string;
  readonly description: string;
  readonly parameters: unknown;
}

export interface ToolServer {
  readonly url: string;
  readonly headersFor: (chatId: string) => Readonly<Record<string, string>>;
  readonly definitions: ReadonlyArray<ToolDefinition>;
}

const IdentifyCaller = McpServer.middleware<{ provides: ToolCaller }>()((effect, { headers }) => {
  const chatId = headers[chatHeader];
  return chatId
    ? Effect.provideService(effect, ToolCaller, { chatId })
    : Effect.fail(new McpSchema.InvalidRequest({ message: "Missing the chat header." }));
});

export function layerToolServer<Self, Tools extends Record<string, Tool.Any>>(
  service: Context.Service<Self, ToolServer>,
  toolkit: Toolkit.Toolkit<Tools>,
) {
  const definitions = Object.values(toolkit.tools).map((tool) => ({
    name: tool.name,
    description: Tool.getDescription(tool) ?? "",
    parameters: Tool.getJsonSchema(tool),
  }));
  const content = Object.fromEntries(
    Object.values(toolkit.tools).flatMap(({ name, toModelOutput }) =>
      toModelOutput ? [[name, (success: unknown) => toMcpContent(toModelOutput(success))]] : [],
    ),
  );

  return Layer.unwrap(
    Effect.sync(() => {
      const authorization = `Bearer ${randomBytes(tokenBytes).toString("hex")}`;

      const endpoint = McpServer.layerHttp({
        name: "Jaquelene",
        version: app.getVersion(),
        path,
        protocols: [McpProtocol.v2025_11_25, McpProtocol.v2025_06_18, McpProtocol.v2025_03_26],
        registrations: McpServer.toolkit(toolkit, { content }).pipe(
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

      const address = Layer.effect(service)(
        HttpServer.addressFormattedWith((url) =>
          Effect.succeed({
            url: url + path,
            definitions,
            headersFor: (chatId: string) => ({
              Authorization: authorization,
              [chatHeader]: chatId,
            }),
          }),
        ),
      );

      return Layer.merge(serve, address).pipe(
        Layer.provide(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 })),
      );
    }),
  );
}
