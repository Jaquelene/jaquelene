import { syntaxTree } from "@codemirror/language";
import { EditorSelection, Prec, RangeSetBuilder, type SelectionRange } from "@codemirror/state";
import {
  type Command,
  Decoration,
  Direction,
  EditorView,
  keymap,
  WidgetType,
} from "@codemirror/view";
import { isCommandKey } from "@jaquelene/ui/keyboard";
import { visibleDecorations } from "#markdown/editor/visible-decorations.ts";
import { getLinkParts, type MarkdownLink, readLink } from "#markdown/syntax.ts";

const chipClass = "md-chip";

export type FollowLink = (link: MarkdownLink, editor: HTMLElement) => void;

export interface LinkChip {
  key: string;
  link: MarkdownLink;
  element: HTMLElement;
}

interface Options {
  isChip: (link: MarkdownLink) => boolean;
  onMount: (chip: LinkChip) => void;
  onUnmount: (element: HTMLElement) => void;
  follow: FollowLink;
}

class ChipWidget extends WidgetType {
  readonly link: MarkdownLink;
  readonly isSelected: boolean;
  readonly options: Options;

  constructor(link: MarkdownLink, isSelected: boolean, options: Options) {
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
    element.className = chipClass;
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
  const { main } = state.selection;
  const builder = new RangeSetBuilder<Decoration>();
  let chipEnd = 0;

  for (const { from, to } of visibleRanges) {
    syntaxTree(state).iterate({
      from,
      to,
      enter(node) {
        if (node.name !== "Link") return true;
        const isOnOneLine = node.to <= state.doc.lineAt(node.from).to;
        const isEditing = main.from > node.from && main.to < node.to;
        const link =
          isOnOneLine && !isEditing && readLink(node, (start, end) => state.sliceDoc(start, end));
        if (link && node.from >= chipEnd && options.isChip(link)) {
          const isSelected = main.from <= node.from && main.to >= node.to;
          const widget = new ChipWidget(link, isSelected, options);
          builder.add(node.from, node.to, Decoration.replace({ widget }));
          chipEnd = node.to;
        }
        return false;
      },
    });
  }
  return builder.finish();
}

export function linkChips(options: Options) {
  const plugin = visibleDecorations((view) => decorate(view, options), {
    dependsOnSelection: true,
  });

  function findChip(view: EditorView, position: number) {
    let chip: { from: number; to: number; link: MarkdownLink } | undefined;
    view.plugin(plugin)?.decorations.between(position, position, (from, to, { spec }) => {
      if (from === position && spec.widget instanceof ChipWidget) {
        chip = { from, to, link: spec.widget.link };
      }
    });
    return chip;
  }

  function findSelectedChip(view: EditorView, { from, to }: SelectionRange) {
    const chip = findChip(view, from);
    return chip?.to === to ? chip : undefined;
  }

  function findClickedChip(view: EditorView, { target, button }: MouseEvent) {
    const element = button === 0 && target instanceof Element && target.closest(`.${chipClass}`);
    return element ? findChip(view, view.posAtDOM(element)) : undefined;
  }

  function selectToward(direction: Direction): Command {
    return (view) => {
      const { main } = view.state.selection;
      if (!main.empty) return false;
      const isForward = view.textDirectionAt(main.head) === direction;
      const crossed = EditorSelection.range(main.head, view.moveByChar(main, isForward).head);
      if (!findSelectedChip(view, crossed)) return false;
      view.dispatch({ selection: crossed, scrollIntoView: true, userEvent: "select" });
      return true;
    };
  }

  function editSelected(view: EditorView) {
    const { main } = view.state.selection;
    if (!findSelectedChip(view, main)) return false;
    let link = syntaxTree(view.state).resolveInner(main.from, 1);
    while (link.name !== "Link" && link.parent) link = link.parent;
    const parts = getLinkParts(link);
    if (!parts) return false;
    view.dispatch({
      selection: { anchor: parts.text.to },
      scrollIntoView: true,
      userEvent: "select",
    });
    return true;
  }

  function followSelected(view: EditorView) {
    const chip = findSelectedChip(view, view.state.selection.main);
    if (chip) options.follow(chip.link, view.contentDOM);
    return Boolean(chip);
  }

  return [
    plugin,
    EditorView.atomicRanges.of((view) => view.plugin(plugin)?.decorations ?? Decoration.none),
    Prec.high(
      keymap.of([
        { key: "ArrowLeft", run: selectToward(Direction.RTL) },
        { key: "ArrowRight", run: selectToward(Direction.LTR) },
        { mac: "Ctrl-b", run: selectToward(Direction.RTL) },
        { mac: "Ctrl-f", run: selectToward(Direction.LTR) },
        { key: "Enter", run: editSelected },
        { key: "Mod-Enter", run: followSelected },
      ]),
    ),
    EditorView.domEventHandlers({
      mousedown(event, view) {
        const chip = findClickedChip(view, event);
        if (!chip) return false;
        event.preventDefault();
        if (!isCommandKey(event)) {
          view.dispatch({ selection: { anchor: chip.from, head: chip.to }, userEvent: "select" });
          view.focus();
        }
        return true;
      },
      click(event, view) {
        const chip = findClickedChip(view, event);
        if (chip && isCommandKey(event)) options.follow(chip.link, view.contentDOM);
        return Boolean(chip);
      },
    }),
  ];
}
