import { renditionMime } from "@jaquelene/imaging";
import { type McpSchema, Prompt } from "effect/ai";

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

export function modelParts(fields: object, image?: Uint8Array) {
  return [
    Prompt.textPart({ text: JSON.stringify(fields) }),
    ...(image ? [Prompt.filePart({ mediaType: renditionMime, data: image })] : []),
  ];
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
