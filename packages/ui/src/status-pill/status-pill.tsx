import { cn } from "cn";
import type { ComponentProps } from "react";

const tones = {
  neutral: "bg-selected text-muted",
  accent: "bg-accent/15 text-accent",
  success: "bg-success/15 text-success",
  danger: "bg-danger/15 text-danger",
};

export type StatusTone = keyof typeof tones;

interface Props extends ComponentProps<"span"> {
  tone: StatusTone;
  pulse?: boolean;
}

export function StatusPill({ tone, pulse, className, children, ...props }: Props) {
  return (
    <span
      {...props}
      className={cn(
        "inline-flex h-5 items-center gap-1.5 rounded-full px-2 text-xs",
        tones[tone],
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full bg-current", pulse && "animate-pulse")} />
      {children}
    </span>
  );
}
