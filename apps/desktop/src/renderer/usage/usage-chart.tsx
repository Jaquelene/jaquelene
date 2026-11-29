import { Tooltip } from "@jaquelene/ui/tooltip";
import { type KeyboardEvent, useState } from "react";
import type { UsagePeriod, UsageRange } from "#bridge/usage.ts";
import { sum } from "#renderer/usage/sum.ts";

const dayAxis = {
  unit: "day",
  format: new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }),
  maxLabels: 7,
};
const monthAxis = {
  unit: "month",
  format: new Intl.DateTimeFormat("en", { month: "short", year: "numeric" }),
  maxLabels: 5,
};

export interface UsageSeries {
  label: string;
  color: string;
  getValue: (period: UsagePeriod) => number | null;
}

interface Props {
  label: string;
  range: UsageRange;
  periods: readonly UsagePeriod[];
  series: readonly UsageSeries[];
  format: (value: number | null) => string;
}

function moveFocus(event: KeyboardEvent<HTMLElement>) {
  const columns = [...event.currentTarget.children];
  const index = columns.findIndex((column) => column === event.target);
  const targets: Partial<Record<string, number>> = {
    ArrowLeft: index - 1,
    ArrowRight: index + 1,
    Home: 0,
    End: columns.length - 1,
  };
  const target = targets[event.key];
  if (target === undefined) return;

  event.preventDefault();
  const column = columns[target];
  if (column instanceof HTMLElement) column.focus();
}

export function UsageChart({ label, range, periods, series, format }: Props) {
  const [tabStop, setTabStop] = useState(periods.length - 1);
  const axis = range === "allTime" ? monthAxis : dayAxis;
  const labelInterval = Math.ceil(periods.length / axis.maxLabels);
  const columns = periods.map((period, index) => {
    const values = series.map(({ label, color, getValue }) => {
      const value = getValue(period);
      return { label, color, size: value ?? 0, text: format(value) };
    });
    return {
      start: period.start,
      date: axis.format.format(period.start),
      showsDate: (periods.length - 1 - index) % labelInterval === 0,
      total: sum(values.map(({ size }) => size)),
      values,
    };
  });
  const highest = Math.max(...columns.map(({ total }) => total));
  if (highest === 0) return null;

  return (
    <div className="grid gap-2 text-xs text-muted tabular-nums">
      <div>
        Highest {axis.unit}: {format(highest)}
      </div>
      <div
        role="group"
        aria-label={`${label} by ${axis.unit}`}
        className="flex h-24 border-y border-line"
        onKeyDown={moveFocus}
      >
        {columns.map(({ start, date, total, values }, index) => (
          <Tooltip.Root key={start}>
            <Tooltip.Trigger
              render={
                <div
                  role="img"
                  aria-label={`${date}: ${values.map(({ label, text }) => `${label} ${text}`).join(", ")}`}
                  tabIndex={index === tabStop ? 0 : -1}
                  className="group flex flex-1 items-end justify-center rounded-sm px-px hover:bg-fill focus-visible:bg-fill"
                  onFocus={() => setTabStop(index)}
                />
              }
            >
              {total > 0 && (
                <div
                  className="flex w-full max-w-6 flex-col-reverse gap-0.5 overflow-hidden rounded-t-sm"
                  style={{ height: `max(2px, ${(total / highest) * 100}%)` }}
                >
                  {values
                    .filter(({ size }) => size > 0)
                    .map(({ label, color, size }) => (
                      <div key={label} className={color} style={{ flexGrow: size / total }} />
                    ))}
                </div>
              )}
            </Tooltip.Trigger>
            <Tooltip.Content className="grid gap-1">
              <div className="text-muted">{date}</div>
              {values.map(({ label, color, text }) => (
                <div key={label} className="flex items-center gap-2 tabular-nums">
                  <span className={`size-2 rounded-full ${color}`} />
                  {label}
                  <span className="ml-auto pl-3">{text}</span>
                </div>
              ))}
            </Tooltip.Content>
          </Tooltip.Root>
        ))}
      </div>
      <div aria-hidden className="flex">
        {columns.map(({ start, date, showsDate }) => (
          <span key={start} className="flex min-w-0 flex-1 justify-center whitespace-nowrap">
            {showsDate && date}
          </span>
        ))}
      </div>
    </div>
  );
}
