import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Collapsible } from "@jaquelene/ui/collapsible";
import type { ReactNode } from "react";
import { usePreference } from "#renderer/preferences/preference.ts";
import type { Store } from "#renderer/store.ts";

interface CardProps {
  title: string;
  openPreference: Store<boolean>;
  children: ReactNode;
}

export function PanelCard({ title, openPreference, children }: CardProps) {
  const [open, setOpen] = usePreference(openPreference);

  return (
    <Collapsible.Root
      open={open}
      onOpenChange={setOpen}
      render={<section />}
      className="surface-raised rounded-xl p-2.5"
    >
      <h2>
        <Collapsible.Trigger>
          {title}
          <HugeiconsIcon icon={ArrowRight01Icon} />
        </Collapsible.Trigger>
      </h2>
      <Collapsible.Panel>
        <div className="grid gap-2 px-1.5 pt-2 pb-1.5">{children}</div>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

interface RowProps {
  label: string;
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
