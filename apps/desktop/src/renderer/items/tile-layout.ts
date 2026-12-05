export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Row {
  start: number;
  end: number;
  top: number;
  height: number;
}

interface JustifyOptions {
  width: number;
  targetHeight: number;
  maxHeight: number;
  gap: number;
  rowGap: number;
}

export function stack(count: number, { width, rowHeight }: { width: number; rowHeight: number }) {
  const boxes: Box[] = [];
  const rows: Row[] = [];
  if (width <= 0) return { boxes, rows, height: 0 };
  for (let index = 0; index < count; index++) {
    const top = index * rowHeight;
    boxes.push({ left: 0, top, width, height: rowHeight });
    rows.push({ start: index, end: index + 1, top, height: rowHeight });
  }
  return { boxes, rows, height: count * rowHeight };
}

export function justify(aspects: readonly number[], options: JustifyOptions) {
  const { width, targetHeight, maxHeight, gap, rowGap } = options;
  const boxes: Box[] = [];
  const rows: Row[] = [];
  if (width <= 0) return { boxes, rows, height: 0 };
  let top = 0;
  let rowStart = 0;

  function placeRow(end: number, height: number) {
    let left = 0;
    for (let index = rowStart; index < end; index++) {
      const boxWidth = (aspects[index] ?? 1) * height;
      boxes.push({ left, top, width: boxWidth, height });
      left += boxWidth + gap;
    }
    rows.push({ start: rowStart, end, top, height });
    top += height + rowGap;
    rowStart = end;
  }

  function fit(count: number, aspectSum: number) {
    return (width - gap * (count - 1)) / aspectSum;
  }

  let aspectSum = 0;
  let index = 0;
  while (index < aspects.length) {
    const aspect = aspects[index] ?? 1;
    const count = index - rowStart + 1;
    const heightWith = fit(count, aspectSum + aspect);
    if (heightWith > targetHeight) {
      aspectSum += aspect;
      index++;
      continue;
    }
    const heightWithout = count > 1 ? fit(count - 1, aspectSum) : Infinity;
    if (heightWithout <= maxHeight && heightWithout - targetHeight < targetHeight - heightWith) {
      placeRow(index, heightWithout);
    } else {
      placeRow(index + 1, heightWith);
      index++;
    }
    aspectSum = 0;
  }
  if (rowStart < aspects.length) placeRow(aspects.length, targetHeight);

  return { boxes, rows, height: Math.max(0, top - rowGap) };
}

const horizontalSteps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };
const verticalSteps: Record<string, number> = { ArrowUp: -1, ArrowDown: 1 };

function centerOf({ left, width }: Box) {
  return left + width / 2;
}

export function findNeighbor(boxes: readonly Box[], index: number, key: string) {
  const across = horizontalSteps[key];
  if (across !== undefined) return boxes[index + across] ? index + across : undefined;
  const from = boxes[index];
  const down = verticalSteps[key];
  if (!from || down === undefined) return undefined;
  const tops = boxes.map(({ top }) => top).filter((top) => (top - from.top) * down > 0);
  const rowTop = down > 0 ? Math.min(...tops) : Math.max(...tops);
  const center = centerOf(from);
  return boxes
    .flatMap((box, candidate) =>
      box.top === rowTop ? [{ candidate, distance: Math.abs(centerOf(box) - center) }] : [],
    )
    .sort((a, b) => a.distance - b.distance)[0]?.candidate;
}
