import { syntaxTree } from "@codemirror/language";
import {
  EditorSelection,
  type EditorState,
  RangeSetBuilder,
  type SelectionRange,
} from "@codemirror/state";
import {
  type Command,
  Decoration,
  type DecorationSet,
  Direction,
  EditorView,
  keymap,
  ViewPlugin,
  type ViewUpdate,
  WidgetType,
} from "@codemirror/view";
import type { SyntaxNode } from "@lezer/common";
import { getLinkParts, removeEscapes } from "#markdown/syntax.ts";

export interface EditorLink {
  url: string;
  label: string;
}

export interface LinkChip {
  key: string;
  link: EditorLink;
  element: HTMLElement;
}

interface Options {
  isChip: (link: EditorLink) => boolean;
  onMount: (chip: LinkChip) => void;
  onUnmount: (element: HTMLElement) => void;
}

function readLink(state: EditorState, node: SyntaxNode): EditorLink | undefined {
  const parts = getLinkParts(node);
  if (!parts?.url) return undefined;
  return {
    url: state.sliceDoc(parts.url.from, parts.url.to),
    label: removeEscapes(state.sliceDoc(parts.label.from, parts.label.to)),
  };
}

class ChipWidget extends WidgetType {
  readonly link: EditorLink;
  readonly isSelected: boolean;
  readonly options: Options;

  constructor(link: EditorLink, isSelected: boolean, options: Options) {
    super();
    this.link = link;
    this.isSelected = isSelected;
    this.options = options;
  }

  private hasSameLink({ link }: ChipWidget) {
    return link.url === this.link.url && link.label === this.link.label;
  }

  override eq(other: ChipWidget) {
    return this.hasSameLink(other) && other.isSelected === this.isSelected;
  }

  override toDOM() {
    const element = document.createElement("span");
    element.className = "md-chip";
    element.toggleAttribute("data-selected", this.isSelected);
    this.options.onMount({ key: crypto.randomUUID(), link: this.link, element });
    return element;
  }

  override updateDOM(element: HTMLElement, _view: EditorView, previous: ChipWidget) {
    if (!this.hasSameLink(previous)) return false;
    element.toggleAttribute("data-selected", this.isSelected);
    return true;
  }

  override destroy(element: HTMLElement) {
    this.options.onUnmount(element);
  }
}

function decorate({ state, visibleRanges }: EditorView, options: Options) {
  const builder = new RangeSetBuilder<Decoration>();
  let end = 0;

  for (const { from, to } of visibleRanges) {
    syntaxTree(state).iterate({
      from,
      to,
      enter({ name, node }) {
        if (name !== "Link") return true;
        const isOnOneLine = node.to <= state.doc.lineAt(node.from).to;
        const link = isOnOneLine && readLink(state, node);
        if (link && node.from >= end && options.isChip(link)) {
          const isSelected = state.selection.ranges.some(
            (range) => range.from <= node.from && range.to >= node.to,
          );
          const widget = new ChipWidget(link, isSelected, options);
          builder.add(node.from, node.to, Decoration.replace({ widget }));
          end = node.to;
        }
        return false;
      },
    });
  }
  return builder.finish();
}

export function linkChips(options: Options) {
  class LinkChips {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = decorate(view, options);
    }

    update({ docChanged, viewportChanged, selectionSet, startState, state, view }: ViewUpdate) {
      const isReparsed = syntaxTree(startState) !== syntaxTree(state);
      if (docChanged || viewportChanged || selectionSet || isReparsed) {
        this.decorations = decorate(view, options);
      }
    }
  }

  const plugin = ViewPlugin.fromClass(LinkChips, {
    decorations: ({ decorations }) => decorations,
    provide: (self) =>
      EditorView.atomicRanges.of((view) => view.plugin(self)?.decorations ?? Decoration.none),
  });

  function isChipRange(view: EditorView, { from, to }: SelectionRange) {
    let isMatch = false;
    view.plugin(plugin)?.decorations.between(from, to, (chipFrom, chipTo) => {
      isMatch ||= chipFrom === from && chipTo === to;
    });
    return isMatch;
  }

  function selectToward(direction: Direction): Command {
    return (view) => {
      const { main } = view.state.selection;
      if (!main.empty) return false;
      const isForward = view.textDirectionAt(main.head) === direction;
      const crossed = EditorSelection.range(main.head, view.moveByChar(main, isForward).head);
      if (!isChipRange(view, crossed)) return false;
      view.dispatch({ selection: crossed, scrollIntoView: true, userEvent: "select" });
      return true;
    };
  }

  function clickSelected(view: EditorView) {
    if (!isChipRange(view, view.state.selection.main)) return false;
    view.contentDOM.querySelector<HTMLElement>(".md-chip[data-selected] > *")?.click();
    return true;
  }

  return [
    plugin,
    keymap.of([
      { key: "ArrowLeft", run: selectToward(Direction.RTL) },
      { key: "ArrowRight", run: selectToward(Direction.LTR) },
      { mac: "Ctrl-b", run: selectToward(Direction.RTL) },
      { mac: "Ctrl-f", run: selectToward(Direction.LTR) },
      { key: "Mod-Enter", run: clickSelected },
    ]),
  ];
}
