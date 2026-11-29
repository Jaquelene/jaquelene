import { Tooltip } from "@jaquelene/ui/tooltip";
import type { UsagePeriod, UsageRange } from "#bridge/usage.ts";
import { formatCost } from "#renderer/usage/format-usage.ts";

const dayAxis = {
  format: new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }),
  maxLabels: 7,
};
const monthAxis = {
  format: new Intl.DateTimeFormat("en", { month: "short", year: "numeric" }),
  maxLabels: 5,
};

function roundUp(cost: number) {
  const magnitude = 10 ** Math.floor(Math.log10(cost));
  const multiple = [1, 2, 4, 6, 8].find((step) => step * magnitude >= cost) ?? 10;
  return multiple * magnitude;
}

interface Props {
  range: UsageRange;
  periods: readonly UsagePeriod[];
}

export function CostChart({ range, periods }: Props) {
  const highestCost = Math.max(...periods.map(({ cost }) => cost ?? 0));
  if (highestCost === 0) return null;

  const limit = roundUp(highestCost);
  const ticks = [limit, limit / 2, 0];
  const { format, maxLabels } = range === "allTime" ? monthAxis : dayAxis;
  const labelInterval = Math.ceil(periods.length / maxLabels);
  const columns = periods.map(({ start, cost }, index) => ({
    start,
    cost: formatCost(cost),
    date: format.format(start),
    height: cost ? `max(2px, ${(cost / limit) * 100}%)` : 0,
    showsDate: (periods.length - 1 - index) % labelInterval === 0,
  }));

  return (
    <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 pr-2 text-xs text-muted tabular-nums">
      <div aria-hidden className="-my-2 flex flex-col justify-between text-right">
        {ticks.map((tick) => (
          <span key={tick}>{formatCost(tick)}</span>
        ))}
      </div>
      <div className="relative h-32">
        <div aria-hidden className="absolute inset-0 flex flex-col justify-between">
          {ticks.map((tick) => (
            <div key={tick} className="border-t border-line" />
          ))}
        </div>
        <ol aria-label="Spending over time" className="relative flex h-full">
          {columns.map(({ start, cost, date, height }) => (
            <Tooltip.Root key={start}>
              <Tooltip.Trigger
                render={<li className="group flex flex-1 items-end justify-center px-px" />}
              >
                <span className="sr-only">
                  {date}: {cost}
                </span>
                <span
                  className="w-full max-w-6 rounded-t-sm bg-series-3 group-hover:opacity-80"
                  style={{ height }}
                />
              </Tooltip.Trigger>
              <Tooltip.Content>
                {cost}
                <span className="text-muted">{date}</span>
              </Tooltip.Content>
            </Tooltip.Root>
          ))}
        </ol>
      </div>
      <div aria-hidden className="col-start-2 flex">
        {columns.map(({ start, date, showsDate }) => (
          <span key={start} className="flex min-w-0 flex-1 justify-center whitespace-nowrap">
            {showsDate && date}
          </span>
        ))}
      </div>
    </div>
  );
}
