import AiBrain03Icon from "@hugeicons-pro/core-stroke-rounded/AiBrain03Icon";
import AiImageIcon from "@hugeicons-pro/core-stroke-rounded/AiImageIcon";
import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import CompassIcon from "@hugeicons-pro/core-stroke-rounded/CompassIcon";
import FilePlusIcon from "@hugeicons-pro/core-stroke-rounded/FilePlusIcon";
import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import FoldVerticalIcon from "@hugeicons-pro/core-stroke-rounded/FoldVerticalIcon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import Search01Icon from "@hugeicons-pro/core-stroke-rounded/Search01Icon";
import Wrench01Icon from "@hugeicons-pro/core-stroke-rounded/Wrench01Icon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Markdown } from "@jaquelene/markdown";
import { Collapsible } from "@jaquelene/ui/collapsible";
import { use, useEffect, useState } from "react";
import { getDocumentName } from "#bridge/documents.ts";
import {
  type CompactionStep,
  isStepRunning,
  isThought,
  isToolStep,
  type ReplyStep,
  type ThoughtStep,
  type ToolStep,
} from "#bridge/steps.ts";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
import { HoldTranscriptContext } from "#renderer/chats/hold-transcript.ts";
import { clockTime, fullTime, Timestamp } from "#renderer/chats/timestamp.tsx";
import { renderDocumentLink } from "#renderer/documents/document-link.tsx";
import { documents } from "#renderer/documents/documents.ts";
import { formatTokens } from "#renderer/format-tokens.ts";
import { useStore } from "#renderer/store.ts";

interface Look {
  icon: IconSvgElement;
  doing: string;
  did: string;
  summarize: (count: number) => string;
}

type ActionStep = ToolStep | CompactionStep;

interface Names {
  document: (id: string, campaignId?: string) => string;
  campaign: (id: string) => string;
}

function countOf(count: number, noun: string) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

function times(count: number) {
  return count === 1 ? "" : ` ${count} times`;
}

function lookOf(step: ActionStep, names: Names): Look {
  switch (step._tag) {
    case "Compaction":
      return {
        icon: FoldVerticalIcon,
        doing: "Compacting context",
        did: "Compacted context",
        summarize: () => "compacted context",
      };
    case "SearchDocuments": {
      const what = step.query ? `documents for “${step.query}”` : null;
      return {
        icon: Search01Icon,
        doing: what ? `Searching ${what}` : "Listing documents",
        did: what ? `Searched ${what}` : "Listed documents",
        summarize: (count) => `searched documents${times(count)}`,
      };
    }
    case "ReadDocument": {
      const name = names.document(step.id, step.campaignId);
      return {
        icon: FileTextIcon,
        doing: `Reading ${name}`,
        did: `Read ${name}`,
        summarize: (count) => `read ${countOf(count, "document")}`,
      };
    }
    case "EditDocument": {
      const name = names.document(step.id, step.campaignId);
      return {
        icon: PencilEdit02Icon,
        doing: `Waiting for your OK to edit ${name}`,
        did: step.status === "done" ? `Edited ${name}` : `Edit to ${name}`,
        summarize: (count) => `proposed ${countOf(count, "edit")}`,
      };
    }
    case "CreateDocument": {
      const name = `“${getDocumentName(step)}”`;
      return {
        icon: FilePlusIcon,
        doing: `Waiting for your OK to create ${name}`,
        did: step.status === "done" ? `Created ${name}` : `New document ${name}`,
        summarize: (count) => `proposed ${countOf(count, "new document")}`,
      };
    }
    case "ListCampaigns":
      return {
        icon: CompassIcon,
        doing: "Listing campaigns",
        did: "Listed campaigns",
        summarize: (count) => `listed campaigns${times(count)}`,
      };
    case "ReadCampaign": {
      const name = names.campaign(step.id);
      return {
        icon: CompassIcon,
        doing: `Reading ${name}`,
        did: `Read ${name}`,
        summarize: (count) => `read ${countOf(count, "campaign")}`,
      };
    }
    case "ReadCampaignMessages": {
      const which = step.before === undefined ? "the latest" : "earlier";
      const name = names.campaign(step.id);
      return {
        icon: CompassIcon,
        doing: `Reading ${which} messages in ${name}`,
        did: `Read ${which} messages in ${name}`,
        summarize: (count) => `read ${countOf(count, "page")} of messages`,
      };
    }
    case "SearchCampaign": {
      const what = `${names.campaign(step.id)} for “${step.query}”`;
      return {
        icon: Search01Icon,
        doing: `Searching ${what}`,
        did: `Searched ${what}`,
        summarize: (count) => `searched campaigns${times(count)}`,
      };
    }
    case "GenerateImage": {
      const name = `“${step.name}”`;
      return {
        icon: AiImageIcon,
        doing: `Making ${name}`,
        did: step.status === "done" ? `Made ${name}` : `Image ${name}`,
        summarize: (count) => `made ${countOf(count, "image")}`,
      };
    }
    case "UnknownTool":
      return {
        icon: Wrench01Icon,
        doing: `Using ${step.name}`,
        did: `Used ${step.name}`,
        summarize: (count) => `used ${countOf(count, "other tool")}`,
      };
  }
}

function useNames(): Names {
  const documentList = useStore(documents);
  const campaignList = useStore(campaigns);
  const campaign = (id: string) =>
    campaignList?.find((known) => known.id === id)?.title ?? "a deleted campaign";
  return {
    document: (id, campaignId) => {
      const document = documentList?.find((known) => known.id === id);
      if (campaignId !== undefined) {
        return `${document ? getDocumentName(document) : "a document"} in ${campaign(campaignId)}`;
      }
      return document ? getDocumentName(document) : "a deleted document";
    },
    campaign,
  };
}

function formatDuration(ms: number) {
  const seconds = Math.max(1, Math.round(ms / 1000));
  return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

function useElapsed(startedAt: number) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return formatDuration(now - startedAt);
}

function LineCounts({ added, removed }: { added: number; removed: number }) {
  if (added === 0 && removed === 0) return null;
  return (
    <span className="shrink-0 tabular-nums">
      {added > 0 && <span className="text-success">+{added}</span>}
      {added > 0 && removed > 0 && " "}
      {removed > 0 && <span className="text-danger">−{removed}</span>}
    </span>
  );
}

function lineCountsOf(steps: readonly ToolStep[]) {
  let added = 0;
  let removed = 0;
  for (const step of steps) {
    if ("added" in step && step.status === "done") {
      added += step.added;
      removed += step.removed;
    }
  }
  return { added, removed };
}

const outcomeLabels = {
  failed: "Failed",
  declined: "Declined",
  blocked: "Blocked",
  stopped: "Stopped",
} as const;

function previewOf(text: string, from: "start" | "end") {
  const lines = text.split("\n").map((line) => line.replace(/[#*_`>]/g, "").trim());
  const meaningful = lines.filter((line) => line !== "");
  return (from === "start" ? meaningful[0] : meaningful.at(-1)) ?? "";
}

function StepTiming({ step: { startedAt, tookMs } }: { step: ReplyStep }) {
  return (
    <>
      {tookMs !== null && <span className="shrink-0 tabular-nums">{formatDuration(tookMs)}</span>}
      <StartTime at={startedAt} />
    </>
  );
}

function StartTime({ at }: { at: number }) {
  return (
    <Timestamp at={at} tooltip={fullTime.format(at)} className="shrink-0 tabular-nums opacity-70">
      {clockTime.format(at)}
    </Timestamp>
  );
}

function ThoughtLine({ step }: { step: ThoughtStep }) {
  const holdTranscript = use(HoldTranscriptContext);
  return (
    <li className="min-w-0">
      <Collapsible.Root onOpenChange={holdTranscript}>
        <Collapsible.Trigger className="-ml-1.5 max-w-full text-muted">
          <HugeiconsIcon icon={AiBrain03Icon} className="size-4 shrink-0" />
          <span className="shrink-0">Thought</span>
          <span className="truncate opacity-70">{previewOf(step.text, "start")}</span>
          <StepTiming step={step} />
        </Collapsible.Trigger>
        <Collapsible.Panel>
          <div className="mt-1 border-l border-edge pl-3 chat-text text-muted select-text">
            <Markdown text={step.text} renderLink={renderDocumentLink} />
          </div>
        </Collapsible.Panel>
      </Collapsible.Root>
    </li>
  );
}

function StepDetail({ step }: { step: ActionStep }) {
  if (step._tag === "Compaction") {
    return (
      step.after !== null && (
        <span className="shrink-0 tabular-nums">
          {formatTokens(step.before)} → {formatTokens(step.after)} tokens
        </span>
      )
    );
  }
  return "added" in step && <LineCounts added={step.added} removed={step.removed} />;
}

function ActionLine({ step, isStopped }: { step: ActionStep; isStopped: boolean }) {
  const { icon, did } = lookOf(step, useNames());
  const outcome = isStopped && step.status === "running" ? "stopped" : step.status;
  return (
    <li className="flex min-w-0 items-center gap-2">
      <HugeiconsIcon icon={icon} className="size-4 shrink-0" />
      <span className="truncate">{did}</span>
      <StepDetail step={step} />
      {outcome !== "running" && outcome !== "done" && (
        <span className={outcome === "failed" ? "text-danger" : ""}>{outcomeLabels[outcome]}</span>
      )}
      <StepTiming step={step} />
    </li>
  );
}

function StepLine({ step, isStopped }: { step: ReplyStep; isStopped: boolean }) {
  return isThought(step) ? (
    <ThoughtLine step={step} />
  ) : (
    <ActionLine step={step} isStopped={isStopped} />
  );
}

function ActiveStep({ step }: { step: ReplyStep }) {
  const names = useNames();
  const elapsed = useElapsed(step.startedAt);
  const { icon, doing } = isThought(step)
    ? { icon: AiBrain03Icon, doing: "Thinking" }
    : lookOf(step, names);
  return (
    <p className="flex min-w-0 items-center gap-2">
      <HugeiconsIcon icon={icon} className="size-4 shrink-0" />
      <span className="shrink-0 shimmer-text">{doing}…</span>
      {isThought(step) && (
        <span className="truncate opacity-70">{previewOf(step.text, "end")}</span>
      )}
      <span className="shrink-0 tabular-nums">{elapsed}</span>
      <StartTime at={step.startedAt} />
    </p>
  );
}

function summarize(steps: readonly ReplyStep[], names: Names) {
  const groups = new Map<ActionStep["_tag"], { step: ActionStep; count: number }>();
  for (const step of steps) {
    if (isThought(step)) continue;
    const group = groups.get(step._tag);
    groups.set(step._tag, { step: group?.step ?? step, count: (group?.count ?? 0) + 1 });
  }
  if (groups.size === 0) return "Thought";
  const text = Array.from(groups.values(), ({ step, count }) =>
    lookOf(step, names).summarize(count),
  ).join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function keyOf(step: ReplyStep, index: number) {
  if (isToolStep(step)) return step.callId;
  return `${step._tag}-${index}`;
}

const chrome = "font-sans text-sm text-muted select-none";

const openStepIds = new Set<string>();

interface Props {
  id: string;
  steps: readonly ReplyStep[];
  isStreaming: boolean;
}

export function Steps({ id, steps, isStreaming }: Props) {
  const names = useNames();
  const holdTranscript = use(HoldTranscriptContext);
  const active = isStreaming ? steps.findLast(isStepRunning) : undefined;

  if (active) {
    return (
      <div className={chrome}>
        <ActiveStep step={active} />
      </div>
    );
  }

  const [only] = steps;
  if (steps.length === 1 && only) {
    return (
      <ol className={chrome}>
        <StepLine step={only} isStopped={!isStreaming} />
      </ol>
    );
  }

  function changeOpen(isOpen: boolean) {
    holdTranscript();
    if (isOpen) openStepIds.add(id);
    else openStepIds.delete(id);
  }

  return (
    <Collapsible.Root
      defaultOpen={openStepIds.has(id)}
      onOpenChange={changeOpen}
      className={chrome}
    >
      <Collapsible.Trigger className="-ml-1.5 text-muted">
        <span className="truncate">{summarize(steps, names)}</span>
        <LineCounts {...lineCountsOf(steps.filter(isToolStep))} />
        <HugeiconsIcon icon={ArrowRight01Icon} />
      </Collapsible.Trigger>
      <Collapsible.Panel>
        <ol className="mt-2 grid gap-1 border-l border-edge pl-3">
          {steps.map((step, index) => (
            <StepLine key={keyOf(step, index)} step={step} isStopped={!isStreaming} />
          ))}
        </ol>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}
