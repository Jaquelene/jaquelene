import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { toasts } from "@jaquelene/ui/toast";
import { useState } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import type { CompactionRecord, CompactionTrigger } from "#bridge/compaction.ts";
import type { ChatUsageRecord } from "#bridge/usage.ts";
import { callBackend } from "#renderer/backend/client.ts";
import type { LiveValue } from "#renderer/backend/live-value.ts";
import { formatUsageTotal } from "#renderer/chats/chat-usage.ts";
import { formatMoment, useToday } from "#renderer/format-time.ts";
import { formatTokens } from "#renderer/format-tokens.ts";
import { providers } from "#renderer/providers/providers.ts";
import { PanelRow } from "#renderer/side-panel/panel-card.tsx";
import { useStore } from "#renderer/store.ts";
import { formatCost, formatCount } from "#renderer/usage/format-usage.ts";

export type LiveCompactions = LiveValue<readonly CompactionRecord[]>;

const triggerLabels: Record<CompactionTrigger, string> = {
  auto: "Automatic",
  manual: "Manual",
};

export function useThreadCompactions(
  compactions: LiveCompactions,
  messages: readonly ChatMessage[],
) {
  const byThroughId = new Map(
    (useStore(compactions) ?? []).map((compaction) => [compaction.throughId, compaction]),
  );
  return messages.flatMap(({ id }) => byThroughId.get(id) ?? []).reverse();
}

function useModelName({ provider, model }: CompactionRecord) {
  const list = useStore(providers) ?? [];
  const models = list.find(({ id }) => id === provider)?.models;
  return (models?._tag === "Ready" && models.models.find(({ id }) => id === model)?.name) || model;
}

function formatChange({ tokensBefore, tokensAfter }: CompactionRecord) {
  return `${formatTokens(tokensBefore)} → ${formatTokens(tokensAfter)}`;
}

function formatRunCosts(records: readonly ChatUsageRecord[]) {
  const runs = new Map<string, ChatUsageRecord[]>();
  for (const record of records) {
    if (record.kind !== "compaction") continue;
    const run = runs.get(record.messageId);
    if (run) run.push(record);
    else runs.set(record.messageId, [record]);
  }
  return ({ runId }: CompactionRecord) => {
    const run = runId === null ? undefined : runs.get(runId);
    return run ? formatUsageTotal(run, "cost", formatCost) : null;
  };
}

export function CompactionsSummary({ compactions }: { compactions: readonly CompactionRecord[] }) {
  return formatCount(compactions.length);
}

interface DetailsProps {
  chatId: string;
  compactions: readonly CompactionRecord[];
  usageRecords: readonly ChatUsageRecord[];
}

export function CompactionsDetails({ chatId, compactions, usageRecords }: DetailsProps) {
  const [openId, setOpenId] = useState<string>();
  const costOf = formatRunCosts(usageRecords);
  const index = compactions.findIndex(({ throughId }) => throughId === openId);
  const open = compactions[index];

  if (open) {
    return (
      <CompactionDetail
        key={open.throughId}
        chatId={chatId}
        compaction={open}
        cost={costOf(open)}
        isInUse={index === 0}
        onBack={() => setOpenId(undefined)}
      />
    );
  }

  if (compactions.length === 0) return <p className="text-muted">No compactions yet</p>;

  return (
    <ul className="-mx-2.5 grid">
      {compactions.map((compaction, position) => (
        <li key={compaction.throughId}>
          <CompactionRow
            compaction={compaction}
            cost={costOf(compaction)}
            isInUse={position === 0}
            onOpen={() => setOpenId(compaction.throughId)}
          />
        </li>
      ))}
    </ul>
  );
}

interface RowProps {
  compaction: CompactionRecord;
  cost: string | null;
  isInUse: boolean;
  onOpen: () => void;
}

function CompactionRow({ compaction, cost, isInUse, onOpen }: RowProps) {
  const time = formatMoment(compaction.createdAt, useToday());
  return (
    <Button variant="ghost" className="h-auto w-full justify-between py-1.5" onClick={onOpen}>
      <span className="grid min-w-0 text-left">
        <span className="truncate">{time}</span>
        <span className="truncate text-muted">{isInUse ? "In use" : "Earlier"}</span>
      </span>
      <span className="grid shrink-0 text-right text-muted tabular-nums">
        <span>{formatChange(compaction)}</span>
        {cost && <span>{cost}</span>}
      </span>
    </Button>
  );
}

interface DetailProps {
  chatId: string;
  compaction: CompactionRecord;
  cost: string | null;
  isInUse: boolean;
  onBack: () => void;
}

function CompactionDetail({ chatId, compaction, cost, isInUse, onBack }: DetailProps) {
  const { throughId, summary, trigger, covered } = compaction;
  const [draft, setDraft] = useState(summary);
  const time = formatMoment(compaction.createdAt, useToday());
  const model = useModelName(compaction);
  const edited = draft.trim();

  function save() {
    callBackend((backend) => backend.EditCompaction({ chatId, throughId, summary: edited })).catch(
      () => toasts.add({ title: "Couldn’t save the summary" }),
    );
  }

  function undo() {
    onBack();
    callBackend((backend) => backend.UndoCompaction({ chatId, throughId })).catch(() =>
      toasts.add({ title: "Couldn’t undo the compaction" }),
    );
  }

  return (
    <>
      <Button variant="ghost" className="-mx-2.5 w-fit px-1.5" onClick={onBack}>
        <HugeiconsIcon icon={ArrowLeft01Icon} className="text-muted" />
        {time}
      </Button>
      <dl className="grid gap-1.5">
        <PanelRow label="Tokens">{formatChange(compaction)}</PanelRow>
        {cost && <PanelRow label="Cost">{cost}</PanelRow>}
        <PanelRow label="Covers">{formatCount(covered)} messages</PanelRow>
        <PanelRow label="How">{triggerLabels[trigger]}</PanelRow>
        <PanelRow label="Written by">{model}</PanelRow>
      </dl>
      <textarea
        aria-label="Summary"
        value={draft}
        readOnly={!isInUse}
        onChange={(event) => setDraft(event.target.value)}
        className="h-64 w-full resize-y rounded-lg border border-line bg-transparent p-2.5 font-mono text-xs outline-none"
      />
      {isInUse ? (
        <>
          <div className="flex gap-1.5">
            <Button disabled={edited === "" || edited === summary} onClick={save}>
              Save
            </Button>
            <Button variant="ghost" className="text-danger" onClick={undo}>
              Undo compaction
            </Button>
          </div>
          <p className="text-muted">
            Edits change what the next reply remembers. Undo sends these messages in full again.
          </p>
        </>
      ) : (
        <p className="text-muted">Only the summary in use can be edited or undone</p>
      )}
    </>
  );
}
