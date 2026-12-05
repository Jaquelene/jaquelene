import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import type { ReactNode } from "react";

interface Props {
  icon: IconSvgElement;
  title: string;
  hint: ReactNode;
  children?: ReactNode;
}

export function EmptyState({ icon, title, hint, children }: Props) {
  return (
    <div className="grid h-full flex-1 place-content-center justify-items-center gap-1.5 p-6 text-center">
      <span className="mb-1.5 grid size-11 place-items-center rounded-xl bg-fill text-muted">
        <HugeiconsIcon icon={icon} className="size-5.5" />
      </span>
      <p className="font-medium">{title}</p>
      <div className="max-w-64 text-muted">{hint}</div>
      {children && <div className="mt-2.5">{children}</div>}
    </div>
  );
}
