import { Meter } from "@jaquelene/ui/meter";
import { ProgressRing } from "@jaquelene/ui/progress-ring";
import { formatTokens } from "#renderer/format-tokens.ts";
import { PanelRow } from "#renderer/side-panel/panel-card.tsx";

const almostFull = 0.9;
const percentFormat = new Intl.NumberFormat("en", { style: "percent", roundingMode: "floor" });

function formatShare(share: number) {
  return share < 0.01 ? "<1%" : percentFormat.format(share);
}

function formatUse(tokens: number | undefined, limit: number | undefined) {
  if (tokens === undefined) return limit ? `Up to ${formatTokens(limit)}` : "–";
  return limit ? `${formatTokens(tokens)} of ${formatTokens(limit)}` : formatTokens(tokens);
}

interface Props {
  tokens: number | undefined;
  limit: number | undefined;
}

function getShare({ tokens, limit }: Props) {
  const share = tokens !== undefined && limit ? tokens / limit : undefined;
  return {
    share,
    used: share === undefined ? "–" : formatShare(share),
    color: share !== undefined && share >= almostFull ? "text-danger" : "",
  };
}

export function ContextSummary(props: Props) {
  const { share, used, color } = getShare(props);

  return (
    <span className={`flex items-center gap-1.5 ${color}`}>
      <ProgressRing
        aria-label="Context used"
        value={Math.min(share ?? 0, 1)}
        className="size-3.5!"
      />
      {used}
    </span>
  );
}

export function ContextDetails(props: Props) {
  const { share, used, color } = getShare(props);

  return (
    <>
      <Meter
        aria-label="Context used"
        max={1}
        value={Math.min(share ?? 0, 1)}
        getAriaValueText={() => (share === undefined ? "Unknown" : used)}
        className={color}
      />
      <dl className="grid gap-2">
        <PanelRow label="Used" className={color}>
          {used}
        </PanelRow>
        <PanelRow label="Tokens">{formatUse(props.tokens, props.limit)}</PanelRow>
      </dl>
    </>
  );
}
