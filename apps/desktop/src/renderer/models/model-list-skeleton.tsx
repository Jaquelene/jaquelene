import { SelectionTick } from "#renderer/models/selection-tick.tsx";

const nameWidths = ["w-36", "w-44", "w-28", "w-40", "w-32", "w-48", "w-36", "w-28", "w-40"];

export function ModelListSkeleton() {
  return (
    <div role="status" aria-label="Loading models" className="flex min-w-0 flex-1 flex-col">
      <div className="h-10 shrink-0 border-b border-edge" />
      <div className="flex-1 overflow-hidden p-1.5">
        {nameWidths.map((width, index) => (
          <div key={index} className="flex h-8 items-center gap-2 pl-2">
            <SelectionTick isSelected={false} />
            <span className="size-4 skeleton" />
            <span className={`h-3 skeleton ${width}`} />
          </div>
        ))}
      </div>
      <div className="h-10 shrink-0 border-t border-edge" />
    </div>
  );
}
