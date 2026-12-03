import { type EditorView, ViewPlugin, type ViewUpdate } from "@codemirror/view";
import type { Insertion } from "#markdown/editor/insertions.ts";

interface Range {
  from: number;
  to: number;
}

class PendingInserts {
  readonly view: EditorView;
  readonly pending = new Set<Range>();

  constructor(view: EditorView) {
    this.view = view;
  }

  async insert(insertion: Promise<Insertion | undefined>) {
    const { view } = this;
    const { from, to } = view.state.selection.main;
    const range = { from, to };
    this.pending.add(range);
    const ready = await insertion.catch(() => undefined);
    if (!this.pending.delete(range) || !ready) return;
    const { selection, scrollIntoView, ...spec } = ready(view.state, range.from, range.to);
    const isCaretThere = view.state.selection.main.to === range.to;
    const following = [...this.pending].filter((other) => other.to === range.to);
    const transaction = view.state.update({
      ...spec,
      ...(isCaretThere && { selection, scrollIntoView }),
      userEvent: "input",
    });
    view.dispatch(transaction);
    const end = transaction.changes.mapPos(range.to, 1);
    for (const other of following) Object.assign(other, { from: end, to: end });
  }

  update({ changes }: ViewUpdate) {
    for (const range of this.pending) {
      const end = changes.mapPos(range.to, -1);
      range.from = changes.touchesRange(range.from, range.to) ? end : changes.mapPos(range.from);
      range.to = end;
    }
  }

  destroy() {
    this.pending.clear();
  }
}

export const pendingInserts = ViewPlugin.fromClass(PendingInserts);

export function insertLater(view: EditorView, insertion: Promise<Insertion | undefined>) {
  void view.plugin(pendingInserts)?.insert(insertion);
}
