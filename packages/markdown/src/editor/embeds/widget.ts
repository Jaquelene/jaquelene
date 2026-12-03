import { EditorView, WidgetType } from "@codemirror/view";
import type { MarkdownLink } from "#markdown/syntax.ts";

export const embedControls = "data-embed-controls";

const estimatedHeight = 320;
const erasers = new Set(["Backspace", "Delete"]);

export interface EmbedActions {
  select: () => void;
  editText: () => void;
  remove: () => void;
  replace: (link: MarkdownLink) => void;
}

export interface Embed extends EmbedActions {
  link: MarkdownLink;
  editor: HTMLElement;
}

export interface EmbedHost {
  key: string;
  embed: Embed;
  element: HTMLElement;
}

export interface EmbedHostOptions {
  onMount: (host: EmbedHost) => void;
  onUnmount: (element: HTMLElement) => void;
}

export type ActionsOf = (view: EditorView, element: HTMLElement) => EmbedActions;

export function isOnEmbedControls(target: EventTarget | null) {
  return target instanceof Element && target.closest(`[${embedControls}]`) !== null;
}

export function createEmbedHosts(actionsOf: ActionsOf, { onMount, onUnmount }: EmbedHostOptions) {
  const heights = new Map<string, number>();
  const urls = new WeakMap<Element, string>();

  const resizes = new ResizeObserver((entries) => {
    for (const { target, borderBoxSize } of entries) {
      const url = urls.get(target);
      const [box] = borderBoxSize;
      if (url === undefined || !box || !(target instanceof HTMLElement)) continue;
      if (target.hasChildNodes()) heights.set(url, box.blockSize);
      EditorView.findFromDOM(target)?.requestMeasure();
    }
  });

  function heightOf(url: string) {
    return heights.get(url) ?? estimatedHeight;
  }

  function mount(view: EditorView, element: HTMLElement, link: MarkdownLink) {
    const embed = { ...actionsOf(view, element), link, editor: view.contentDOM };
    element.style.setProperty("--md-embed-reserved", `${heightOf(link.url)}px`);
    element.addEventListener("mousedown", ({ button, target }) => {
      if (button === 2 || isOnEmbedControls(target)) embed.select();
    });
    element.addEventListener("keydown", (event) => {
      if (!erasers.has(event.key) || event.target instanceof HTMLInputElement) return;
      event.preventDefault();
      embed.remove();
    });
    urls.set(element, link.url);
    resizes.observe(element);
    onMount({ key: crypto.randomUUID(), embed, element });
  }

  function unmount(element: HTMLElement) {
    resizes.unobserve(element);
    onUnmount(element);
  }

  return { heightOf, mount, unmount };
}

type EmbedHosts = ReturnType<typeof createEmbedHosts>;

export class EmbedWidget extends WidgetType {
  readonly link: MarkdownLink;
  readonly isSelected: boolean;
  readonly hosts: EmbedHosts;

  constructor(link: MarkdownLink, isSelected: boolean, hosts: EmbedHosts) {
    super();
    this.link = link;
    this.isSelected = isSelected;
    this.hosts = hosts;
  }

  private hasSameLink({ link }: EmbedWidget) {
    return link.url === this.link.url && link.label === this.link.label;
  }

  override get estimatedHeight() {
    return this.hosts.heightOf(this.link.url);
  }

  override eq(other: EmbedWidget) {
    return this.hasSameLink(other) && other.isSelected === this.isSelected;
  }

  override toDOM(view: EditorView) {
    const element = document.createElement("div");
    element.className = "md-embed";
    element.toggleAttribute("data-selected", this.isSelected);
    this.hosts.mount(view, element, this.link);
    return element;
  }

  override updateDOM(element: HTMLElement, _view: EditorView, previous: EmbedWidget) {
    if (!this.hasSameLink(previous)) return false;
    element.toggleAttribute("data-selected", this.isSelected);
    return true;
  }

  override destroy(element: HTMLElement) {
    this.hosts.unmount(element);
  }

  override ignoreEvent(event: Event) {
    const isRepeatClick = event instanceof MouseEvent && event.detail > 1;
    return isRepeatClick || isOnEmbedControls(event.target);
  }
}
