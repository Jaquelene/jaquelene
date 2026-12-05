const termPattern = /[\p{L}\p{M}\p{N}]+/gu;

export function searchTerms(query: string) {
  return Array.from(query.matchAll(termPattern), ([term]) => term);
}

export function toMatchQuery(query: string) {
  const terms = searchTerms(query);
  return terms.length === 0 ? null : terms.map((term) => `"${term}"*`).join(" ");
}
