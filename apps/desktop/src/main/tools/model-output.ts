import { dataUrl } from "@jaquelene/imaging";
import type { McpSchema, Prompt } from "effect/ai";

type Part = Prompt.ToolModelOutputPart;
type ImagePart = Prompt.FilePart & { readonly data: Uint8Array };

function isImage(part: Part): part is ImagePart {
  return (
    part.type === "file" && part.mediaType.startsWith("image/") && part.data instanceof Uint8Array
  );
}

function textOf(parts: ReadonlyArray<Part>) {
  return parts.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n");
}

export function toMcpContent(parts: ReadonlyArray<Part>): McpSchema.CallToolResult["content"] {
  return [
    { type: "text", text: textOf(parts) },
    ...parts.filter(isImage).map(({ data, mediaType }) => ({
      type: "image" as const,
      data,
      mimeType: mediaType,
    })),
  ];
}

export function toToolOutput(parts: ReadonlyArray<Part>) {
  return {
    output: textOf(parts),
    images: parts.filter(isImage).map(({ data, mediaType }) => dataUrl(mediaType, data)),
  };
}
