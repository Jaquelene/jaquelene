const textCanvas = document.createElement("canvas").getContext("2d");

export function inputCaretX(input: HTMLInputElement) {
  const style = getComputedStyle(input);
  const { value, selectionStart, selectionEnd, selectionDirection } = input;
  const caret = (selectionDirection === "backward" ? selectionStart : selectionEnd) ?? value.length;
  const textLeft =
    input.getBoundingClientRect().left +
    input.clientLeft +
    Number.parseFloat(style.paddingLeft) -
    input.scrollLeft;
  if (!textCanvas) return textLeft;
  textCanvas.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  return textLeft + textCanvas.measureText(value.slice(0, caret)).width;
}
