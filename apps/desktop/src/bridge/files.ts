import { Schema } from "effect";

export const fileKinds = ["document", "image"] as const;
export const FileKind = Schema.Literals(fileKinds);
export type FileKind = typeof FileKind.Type;

export const fileLinkPrefix = "file:";
const label = String.raw`(?:\\.|[^\\[\]])*`;
const fileReference = new RegExp(
  String.raw`(!?)\[(${label}(?:\[${label}\]${label})*)\]\(${fileLinkPrefix}([^()\s]+)\)`,
  "g",
);

export function getFileLink(id: string) {
  return fileLinkPrefix + id;
}

export function findFileId(url: string) {
  return url.startsWith(fileLinkPrefix) ? url.slice(fileLinkPrefix.length) : undefined;
}

function findFileIds(text: string, embedded: boolean) {
  return Array.from(text.matchAll(fileReference)).flatMap(([, embed, , id]) =>
    Boolean(embed) === embedded ? [id] : [],
  );
}

export function findLinkedFileIds(text: string) {
  return findFileIds(text, false);
}

export function findEmbeddedFileIds(text: string) {
  return findFileIds(text, true);
}

export function replaceFileLinks(
  text: string,
  replace: (link: { label: string; id: string; text: string }) => string,
) {
  return text.replace(fileReference, (reference, embed: string, label: string, id: string) =>
    embed ? reference : replace({ label, id, text: reference }),
  );
}
