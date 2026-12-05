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

export function snippetAround(text: string, terms: readonly string[]) {
  const lower = text.toLowerCase();
  const found = terms.map((term) => lower.indexOf(term.toLowerCase())).filter((at) => at >= 0);
  const start = found.length > 0 ? Math.max(0, Math.min(...found) - snippetLead) : 0;
  return text.slice(start, start + snippetLength);
}
