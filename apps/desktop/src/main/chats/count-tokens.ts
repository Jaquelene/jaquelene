const charsPerToken = 3.5;

export function countTokens(...texts: ReadonlyArray<string>) {
  return texts.reduce((total, text) => total + Math.ceil(text.length / charsPerToken), 0);
}
