export function observeSize(elements: readonly Element[], onChange: () => void) {
  const observer = new ResizeObserver(onChange);
  for (const element of elements) observer.observe(element);
  onChange();
  return () => observer.disconnect();
}
