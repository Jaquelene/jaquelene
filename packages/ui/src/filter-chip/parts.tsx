import { cn } from "cn";
import type { ComponentProps, ReactNode } from "react";

const segment =
  "flex min-w-0 shrink-0 items-center gap-1.5 border-r border-edge px-2 last:border-r-0 [&_svg]:size-3.5 [&_svg]:shrink-0";

const interactive = "interactive max-w-56 outline-none focus-visible:wash data-popup-open:wash";

export function Root({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-7 max-w-full items-stretch overflow-hidden rounded-lg text-sm surface-control">
      {children}
    </span>
  );
}

export function Label({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className={segment}>
      <span className="text-muted">{icon}</span>
      <span className="truncate">{children}</span>
    </span>
  );
}

export function Button({ className, children, ...props }: ComponentProps<"button">) {
  return (
    <button type="button" {...props} className={cn(segment, interactive, className)}>
      <span className="truncate">{children}</span>
    </button>
  );
}

interface RemoveProps {
  label: string;
  icon: ReactNode;
  onRemove: () => void;
}

export function Remove({ label, icon, onRemove }: RemoveProps) {
  return (
    <button
      type="button"
      aria-label={`Remove ${label.toLowerCase()} filter`}
      className={cn(segment, interactive, "px-1.5 text-muted hover:text-foreground")}
      onClick={onRemove}
    >
      {icon}
    </button>
  );
}

export function Join(props: Omit<ComponentProps<"button">, "className">) {
  return (
    <button
      type="button"
      {...props}
      className="interactive-quiet h-7 rounded-lg px-1.5 text-sm outline-none focus-visible:wash"
    />
  );
}
