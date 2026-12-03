import { syntaxTree } from "@codemirror/language";
import { type EditorState, StateField, type Text, type Transaction } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { getLinkParts, type MarkdownLink, readLink } from "#markdown/syntax.ts";

export const embedOpener = "![";

interface Range {
  from: number;
  to: number;
}

export interface EmbedLine extends Range {
  link: MarkdownLink;
  image: Range;
  label: Range;
  fillsLine: boolean;
}

export interface Embeds {
  openings: readonly number[];
  lines: readonly EmbedLine[];
  blocks: readonly EmbedLine[];
  textAt: number | undefined;
}

export type EmbedsField = StateField<Embeds>;

function openingsIn(doc: Text, from: number, to: number) {
  const text = doc.sliceString(from, to);
  const openings: number[] = [];
  for (
    let at = text.indexOf(embedOpener);
    at !== -1;
    at = text.indexOf(embedOpener, at + embedOpener.length)
  ) {
    openings.push(from + at);
  }
  return openings;
}

function openingsAfter(openings: readonly number[], { changes, newDoc }: Transaction) {
  const touched: Range[] = [];
  changes.iterChangedRanges((_fromA, _toA, from, to) =>
    touched.push({ from: Math.max(0, from - 1), to: to + 1 }),
  );
  const kept = openings
    .map((at) => changes.mapPos(at, 1))
    .filter((at) => !touched.some(({ from, to }) => from <= at && at <= to));
  const found = touched.flatMap(({ from, to }) =>
    openingsIn(newDoc, from, to + embedOpener.length),
  );
  return [...new Set([...kept, ...found])].sort((a, b) => a - b);
}

function embedAt(state: EditorState, opening: number): EmbedLine | undefined {
  const image = syntaxTree(state).resolveInner(opening, 1).parent;
  const paragraph = image?.parent;
  if (image?.name !== "Image" || image.from !== opening || paragraph?.name !== "Paragraph") {
    return undefined;
  }
  const { from, to } = state.doc.lineAt(opening);
  if (image.to > to) return undefined;
  const isBlank = (start: number, end: number) => state.sliceDoc(start, end).trim() === "";
  if (!isBlank(Math.max(from, paragraph.from), image.from) || !isBlank(image.to, to)) {
    return undefined;
  }
  const parts = getLinkParts(image);
  const link = readLink(image, (start, end) => state.sliceDoc(start, end));
  if (!parts || !link) return undefined;
  return {
    from,
    to,
    link,
    image: { from: image.from, to: image.to },
    label: parts.text,
    fillsLine: isBlank(from, image.from),
  };
}

function textAtIn(state: EditorState, lines: readonly EmbedLine[], shown: number | undefined) {
  const { main } = state.selection;
  const start = state.doc.lineAt(main.head).from;
  if (shown !== undefined && state.doc.lineAt(shown).from === start) return start;
  const isInside = ({ from, to }: Range) =>
    from <= main.from && main.to <= to && main.to - main.from < to - from;
  return !main.empty && lines.some(isInside) ? start : undefined;
}

function embedsOf(
  openings: readonly number[],
  lines: readonly EmbedLine[],
  textAt: number | undefined,
): Embeds {
  const blocks = lines.filter(({ from, fillsLine }) => fillsLine && from !== textAt);
  return { openings, lines, blocks, textAt };
}

export function embedsField(recognizes: (url: string) => boolean): EmbedsField {
  function linesIn(state: EditorState, openings: readonly number[]) {
    return openings.flatMap((opening) => {
      const line = embedAt(state, opening);
      return line && recognizes(line.link.url) ? [line] : [];
    });
  }

  return StateField.define<Embeds>({
    create(state) {
      const openings = openingsIn(state.doc, 0, state.doc.length);
      const lines = linesIn(state, openings);
      return embedsOf(openings, lines, textAtIn(state, lines, undefined));
    },
    update(embeds, transaction) {
      const { changes, docChanged, selection, startState, state } = transaction;
      const isStale = docChanged || syntaxTree(state) !== syntaxTree(startState);
      if (!isStale && !selection) return embeds;
      const openings = docChanged ? openingsAfter(embeds.openings, transaction) : embeds.openings;
      const lines = isStale ? linesIn(state, openings) : embeds.lines;
      const shown = embeds.textAt === undefined ? undefined : changes.mapPos(embeds.textAt, -1);
      const textAt = textAtIn(state, lines, shown);
      return isStale || textAt !== embeds.textAt ? embedsOf(openings, lines, textAt) : embeds;
    },
  });
}

export function embedAround(embeds: readonly EmbedLine[], position: number) {
  return embeds.find(({ from, to }) => from <= position && position <= to);
}

export function caretOf(state: EditorState) {
  const { ranges, main } = state.selection;
  const isCaret = ranges.length === 1 && main.empty && state.facet(EditorView.editable);
  return isCaret ? main.head : undefined;
}

export function caretBlock(state: EditorState, field: EmbedsField) {
  const caret = caretOf(state);
  return caret === undefined ? undefined : embedAround(state.field(field).blocks, caret);
}
