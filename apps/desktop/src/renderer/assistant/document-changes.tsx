import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { diffLines } from "diff";

const contextLines = 2;

type Row = { kind: "added" | "removed" | "same" | "gap"; text: string };

const looks: Record<Row["kind"], { mark: string; className: string }> = {
  added: { mark: "+", className: "bg-success/10 text-success" },
  removed: { mark: "−", className: "bg-danger/10 text-danger" },
  same: { mark: " ", className: "text-muted" },
  gap: { mark: " ", className: "text-muted" },
};

function toRows(before: string, after: string): Row[] {
  const rows = diffLines(before, after).flatMap(({ value, added, removed }) => {
    const kind = added ? "added" : removed ? "removed" : "same";
    return value
      .replace(/\n$/, "")
      .split("\n")
      .map((text): Row => ({ kind, text }));
  });
  const shown: Row[] = [];
  rows.forEach((row, index) => {
    const nearby = rows.slice(Math.max(0, index - contextLines), index + contextLines + 1);
    if (nearby.some(({ kind }) => kind !== "same")) shown.push(row);
    else if (shown.at(-1)?.kind !== "gap") shown.push({ kind: "gap", text: "…" });
  });
  return shown;
}

export function DocumentChanges({ before, after }: { before: string; after: string }) {
  return (
    <ScrollArea className="max-h-64 rounded-lg border border-line bg-surface">
      <div className="py-1.5 font-mono text-sm whitespace-pre-wrap select-text">
        {toRows(before, after).map(({ kind, text }, index) => (
          <div key={index} className={`flex gap-2 px-3 ${looks[kind].className}`}>
            <span aria-hidden className="shrink-0">
              {looks[kind].mark}
            </span>
            <span className="min-h-lh min-w-0 wrap-anywhere">{text}</span>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
