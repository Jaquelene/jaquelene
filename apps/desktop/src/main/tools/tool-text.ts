export const toolTextLimit = 32_000;
export const snippetLead = 80;
export const snippetLength = 240;
export const snippetTokens = 40;
export const maxMatches = 20;

export function cutText(text: string, limit = toolTextLimit) {
  return text.length <= limit
    ? { text, isCut: false }
    : { text: text.slice(0, Math.max(0, limit)), isCut: true };
}

export function snippetAround(text: string, query: string) {
  const start = Math.max(0, text.toLowerCase().indexOf(query.toLowerCase()) - snippetLead);
  return text.slice(start, start + snippetLength);
}
