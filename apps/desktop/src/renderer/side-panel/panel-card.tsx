import type { ReactNode } from "react";

export function PanelCard({ children }: { children: ReactNode }) {
  return <section className="surface-raised grid gap-2 rounded-xl px-4 py-3">{children}</section>;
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
