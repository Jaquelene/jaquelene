const textCanvas = document.createElement("canvas").getContext("2d");

function measureInput(input: HTMLInputElement) {
  const style = getComputedStyle(input);
  const left =
    input.getBoundingClientRect().left +
    input.clientLeft +
    Number.parseFloat(style.paddingLeft) -
    input.scrollLeft;
  if (textCanvas) {
    textCanvas.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  }
  const widthTo = (index: number) =>
    textCanvas?.measureText(input.value.slice(0, index)).width ?? 0;
  return { left, widthTo };
}

export function inputCaretX(input: HTMLInputElement) {
  const { value, selectionStart, selectionEnd, selectionDirection } = input;
  const caret = (selectionDirection === "backward" ? selectionStart : selectionEnd) ?? value.length;
  const { left, widthTo } = measureInput(input);
  return left + widthTo(caret);
}

export function inputCaretAt(input: HTMLInputElement, x: number) {
  const { left, widthTo } = measureInput(input);
  const offset = x - left;
  let low = 0;
  let high = input.value.length;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (widthTo(middle) <= offset) low = middle;
    else high = middle - 1;
  }
  const next = low + 1;
  const isNextCloser = next <= input.value.length && widthTo(next) - offset < offset - widthTo(low);
  return isNextCloser ? next : low;
}
