export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface JustifyOptions {
  width: number;
  targetHeight: number;
  maxHeight: number;
  gap: number;
  rowGap: number;
}

export function justify(aspects: readonly number[], options: JustifyOptions) {
  const { width, targetHeight, maxHeight, gap, rowGap } = options;
  const boxes: Box[] = [];
  if (width <= 0) return { boxes, height: 0 };
  let top = 0;
  let rowStart = 0;

  function placeRow(end: number, height: number) {
    let left = 0;
    for (let index = rowStart; index < end; index++) {
      const boxWidth = (aspects[index] ?? 1) * height;
      boxes.push({ left, top, width: boxWidth, height });
      left += boxWidth + gap;
    }
    top += height + rowGap;
    rowStart = end;
  }

  let aspectSum = 0;
  for (let index = 0; index < aspects.length; index++) {
    aspectSum += aspects[index] ?? 1;
    const count = index - rowStart + 1;
    const height = (width - gap * (count - 1)) / aspectSum;
    if (height <= targetHeight) {
      placeRow(index + 1, Math.min(height, maxHeight));
      aspectSum = 0;
    }
  }
  if (rowStart < aspects.length) placeRow(aspects.length, targetHeight);

  return { boxes, height: Math.max(0, top - rowGap) };
}

function centerOf({ left, width }: Box) {
  return left + width / 2;
}

function findAdjacentRow(boxes: readonly Box[], index: number, direction: 1 | -1) {
  const top = boxes[index]?.top;
  const row: number[] = [];
  for (let next = index + direction; next >= 0 && next < boxes.length; next += direction) {
    const nextTop = boxes[next]?.top;
    if (nextTop === top) continue;
    if (row.length > 0 && nextTop !== boxes[row[0] ?? 0]?.top) break;
    row.push(next);
  }
  return row;
}

export function findNeighbor(boxes: readonly Box[], index: number, key: string) {
  const from = boxes[index];
  if (!from) return undefined;
  if (key === "ArrowLeft") return index > 0 ? index - 1 : undefined;
  if (key === "ArrowRight") return index < boxes.length - 1 ? index + 1 : undefined;
  if (key !== "ArrowUp" && key !== "ArrowDown") return undefined;
  const center = centerOf(from);
  const distance = (candidate: number) => Math.abs(centerOf(boxes[candidate] ?? from) - center);
  return findAdjacentRow(boxes, index, key === "ArrowUp" ? -1 : 1).reduce<number | undefined>(
    (nearest, candidate) =>
      nearest === undefined || distance(candidate) < distance(nearest) ? candidate : nearest,
    undefined,
  );
}
