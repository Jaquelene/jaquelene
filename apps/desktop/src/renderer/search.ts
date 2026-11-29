export function createSearch(query: string) {
  const words = query.toLowerCase().split(/\s+/);
  return (text: string) => {
    const searched = text.toLowerCase();
    return words.every((word) => searched.includes(word));
  };
}
