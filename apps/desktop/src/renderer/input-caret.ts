const measure = document.createElement("canvas").getContext("2d");

export function inputCaretX(input: HTMLInputElement) {
  const style = getComputedStyle(input);
  const { value, selectionStart, selectionEnd, selectionDirection } = input;
  const caret = (selectionDirection === "backward" ? selectionStart : selectionEnd) ?? value.length;
  const textLeft =
    input.getBoundingClientRect().left +
    input.clientLeft +
    Number.parseFloat(style.paddingLeft) -
    input.scrollLeft;
  if (!measure) return textLeft;
  measure.font = style.font;
  return textLeft + measure.measureText(value.slice(0, caret)).width;
}
