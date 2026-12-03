import { type Document, getDocumentName } from "#bridge/documents.ts";

export function formatDocument(name: string, text: string) {
  return `<document name=${JSON.stringify(name)}>\n${text}\n</document>`;
}

export function describeDocument(document: Document, replaceLinks: (text: string) => string) {
  return formatDocument(getDocumentName(document), replaceLinks(document.text).trim());
}
