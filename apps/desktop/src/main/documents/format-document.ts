export function formatDocument(name: string, text: string) {
  return `<document name=${JSON.stringify(name)}>\n${text}\n</document>`;
}
