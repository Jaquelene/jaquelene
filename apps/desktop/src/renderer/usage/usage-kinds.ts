import { UsageKind } from "#bridge/usage.ts";

interface UsageKindInfo {
  readonly label: string;
  readonly description: string;
  readonly color: string;
  readonly units: readonly [one: string, many: string];
}

export const usageKinds: Record<UsageKind, UsageKindInfo> = {
  reply: {
    label: "Replies",
    description: "Writing replies, including tool use",
    color: "bg-accent",
    units: ["reply", "replies"],
  },
  compaction: {
    label: "Compaction",
    description: "Summarizing earlier messages to fit the context",
    color: "bg-series-1",
    units: ["summary", "summaries"],
  },
  image: {
    label: "Images",
    description: "Generating images",
    color: "bg-series-4",
    units: ["image", "images"],
  },
};

export function groupByKind<Item extends { kind: UsageKind }>(records: readonly Item[]) {
  return UsageKind.literals.flatMap((kind) => {
    const ofKind = records.filter((record) => record.kind === kind);
    return ofKind.length > 0 ? [{ kind, records: ofKind }] : [];
  });
}
