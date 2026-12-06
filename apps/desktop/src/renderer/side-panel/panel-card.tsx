import { createContext, type ReactNode, use } from "react";

const surfaces = { raised: "surface-raised", panel: "surface-panel" };

export const PanelCardSurface = createContext<keyof typeof surfaces>("raised");

export function PanelCard({ children }: { children: ReactNode }) {
  const surface = surfaces[use(PanelCardSurface)];
  return <section className={`${surface} grid gap-2 rounded-xl px-4 py-3`}>{children}</section>;
}

interface RowProps {
  label: ReactNode;
  className?: string;
  children: ReactNode;
}

export function PanelRow({ label, className = "", children }: RowProps) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className={`tabular-nums ${className}`}>{children}</dd>
    </div>
  );
}
