import { type EditorState, type Range, StateField } from "@codemirror/state";
import { Decoration, type DecorationSet, EditorView } from "@codemirror/view";
import { embedActions, embedEditing } from "#markdown/editor/embeds/editing.ts";
import { embedFiles, type EmbedFiles } from "#markdown/editor/embeds/files.ts";
import { caretBlock, type EmbedLine, embedsField } from "#markdown/editor/embeds/lines.ts";
import {
  createEmbedHosts,
  type EmbedHostOptions,
  EmbedWidget,
} from "#markdown/editor/embeds/widget.ts";

export { embedOpener } from "#markdown/editor/embeds/lines.ts";
export {
  type Embed,
  embedControls,
  type EmbedHost,
  isOnEmbedControls,
} from "#markdown/editor/embeds/widget.ts";
export type { EmbedFiles } from "#markdown/editor/embeds/files.ts";

const blockLine = Decoration.line({ class: "md-embed-line" });

interface Drawn {
  blocks: DecorationSet;
  previews: DecorationSet;
  hidesCaret: boolean;
}

interface Options extends EmbedHostOptions {
  recognizes: (url: string) => boolean;
  fromFiles: EmbedFiles;
}

export function embeds({ recognizes, fromFiles, ...hostOptions }: Options) {
  const field = embedsField(recognizes);
  const hosts = createEmbedHosts(embedActions(field), hostOptions);

  function draw(state: EditorState): Drawn {
    const { lines, blocks } = state.field(field);
    const caret = caretBlock(state, field);
    const isSelected = (block: EmbedLine) =>
      block === caret ||
      state.selection.ranges.some(
        ({ empty, from, to }) => !empty && from <= block.from && block.to <= to,
      );
    const hidden = new Set(blocks);
    const drawnBlocks: Range<Decoration>[] = [];
    const drawnPreviews: Range<Decoration>[] = [];
    for (const line of lines) {
      const isBlock = hidden.has(line);
      const widget = new EmbedWidget(line.link, isBlock && isSelected(line), hosts);
      if (isBlock) {
        drawnBlocks.push(
          blockLine.range(line.from),
          Decoration.replace({ widget }).range(line.from, line.to),
        );
      } else {
        drawnPreviews.push(Decoration.widget({ widget, block: true, side: 1 }).range(line.to));
      }
    }
    return {
      blocks: Decoration.set(drawnBlocks),
      previews: Decoration.set(drawnPreviews),
      hidesCaret: caret !== undefined,
    };
  }

  const drawing = StateField.define<Drawn>({
    create: draw,
    update(drawn, { selection, startState, state }) {
      const isUnchanged =
        !selection &&
        state.field(field) === startState.field(field) &&
        state.facet(EditorView.editable) === startState.facet(EditorView.editable);
      return isUnchanged ? drawn : draw(state);
    },
    provide: (self) => [
      EditorView.decorations.from(self, ({ blocks }) => blocks),
      EditorView.decorations.from(self, ({ previews }) => previews),
      EditorView.atomicRanges.of((view) => view.state.field(self).blocks),
      EditorView.editorAttributes.from(self, ({ hidesCaret }): Record<string, string> =>
        hidesCaret ? { "data-caret-hidden": "" } : {},
      ),
    ],
  });

  return [field, drawing, embedEditing(field), embedFiles(fromFiles)];
}
