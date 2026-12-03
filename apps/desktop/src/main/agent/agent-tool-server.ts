import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { NodeHttpServer } from "@effect/platform-node";
import { Context, Effect, Layer } from "effect";
import { McpProtocol, McpServer } from "effect/ai";
import { HttpRouter, HttpServer, HttpServerRequest, HttpServerResponse } from "effect/http";
import { app } from "electron";
import { AgentToolkit, makeAgentToolHandlers } from "#main/agent/agent-toolkit.ts";
import type { ToolServer } from "#main/providers/chat-provider.ts";

const path = "/mcp";
const tokenBytes = 32;

export class AgentToolServer extends Context.Service<AgentToolServer, ToolServer>()(
  "@jaquelene/desktop/AgentToolServer",
) {
  static readonly layer = Layer.unwrap(
    Effect.sync(() => {
      const authorization = `Bearer ${randomBytes(tokenBytes).toString("hex")}`;

      const endpoint = McpServer.layerHttp({
        name: "Jaquelene",
        version: app.getVersion(),
        path,
        protocols: [McpProtocol.v2025_11_25, McpProtocol.v2025_06_18, McpProtocol.v2025_03_26],
        registrations: McpServer.toolkit(AgentToolkit).pipe(
          Layer.provide(AgentToolkit.toLayer(makeAgentToolHandlers)),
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

      const address = Layer.effect(AgentToolServer)(
        HttpServer.addressFormattedWith((url) =>
          Effect.succeed({ url: url + path, headers: { Authorization: authorization } }),
        ),
      );

      return Layer.merge(serve, address).pipe(
        Layer.provide(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 })),
      );
    }),
  );
}
