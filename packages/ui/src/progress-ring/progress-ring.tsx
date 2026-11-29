import { cn } from "cn";
import type { ComponentProps } from "react";

interface ProgressRingProps extends Omit<ComponentProps<"svg">, "children" | "role" | "viewBox"> {
  value: number;
  "aria-label": string;
}

const circle = {
  cx: 16,
  cy: 16,
  r: 15,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
} as const;

export function ProgressRing({ value, className, ...props }: ProgressRingProps) {
  return (
    <svg
      {...props}
      viewBox="0 0 32 32"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      className={cn("-rotate-90", className)}
    >
      <circle {...circle} className="opacity-20" />
      <circle
        {...circle}
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - value}
        className="transition-[stroke-dashoffset] duration-500"
      />
    </svg>
  );
}
