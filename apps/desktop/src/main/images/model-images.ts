import { dataUrl, renditionMime } from "@jaquelene/imaging";
import { Prompt } from "effect/ai";

export const seenSize = 1024;
export const detailSize = 2048;

export function toImageUrl(rendition: Uint8Array) {
  return dataUrl(renditionMime, rendition);
}

export function modelParts(fields: object, image?: Uint8Array) {
  return [
    Prompt.textPart({ text: JSON.stringify(fields) }),
    ...(image ? [Prompt.filePart({ mediaType: renditionMime, data: image })] : []),
  ];
}
