import { dataUrl, renditionMime } from "@jaquelene/imaging";

export const seenSize = 1024;
export const detailSize = 2048;

export function toImageUrl(rendition: Uint8Array) {
  return dataUrl(renditionMime, rendition);
}
