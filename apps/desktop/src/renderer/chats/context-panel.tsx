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

function getContextUse({ tokens, limit }: Props) {
  const share = tokens !== undefined && limit ? tokens / limit : undefined;
  return {
    share,
    fill: Math.min(share ?? 0, 1),
    used: share === undefined ? "–" : formatShare(share),
    color: share !== undefined && share >= almostFull ? "text-danger" : "",
  };
}

export function ContextSummary(props: Props) {
  const { fill, used, color } = getContextUse(props);

  return (
    <span className={`flex items-center gap-1.5 ${color}`}>
      <ProgressRing aria-label="Context used" value={fill} />
      {used}
    </span>
  );
}

export function ContextDetails(props: Props) {
  const { share, fill, used, color } = getContextUse(props);

  return (
    <>
      <Meter
        aria-label="Context used"
        max={1}
        value={fill}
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
