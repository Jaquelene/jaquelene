import AiImageIcon from "@hugeicons-pro/core-stroke-rounded/AiImageIcon";
import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import Brain03Icon from "@hugeicons-pro/core-stroke-rounded/Brain03Icon";
import FilePlusIcon from "@hugeicons-pro/core-stroke-rounded/FilePlusIcon";
import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import FoldVerticalIcon from "@hugeicons-pro/core-stroke-rounded/FoldVerticalIcon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import Search01Icon from "@hugeicons-pro/core-stroke-rounded/Search01Icon";
import ViewIcon from "@hugeicons-pro/core-stroke-rounded/ViewIcon";
import Wrench01Icon from "@hugeicons-pro/core-stroke-rounded/Wrench01Icon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Markdown } from "@jaquelene/markdown";
import { Collapsible } from "@jaquelene/ui/collapsible";
import { createContext, type ReactNode, use, useEffect, useState } from "react";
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
import { assets } from "#renderer/assets/assets.ts";
import { campaignIcon } from "#renderer/campaigns/campaign-icon.ts";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
import { HoldTranscriptContext } from "#renderer/chats/hold-transcript.ts";
import { renderDocumentLink } from "#renderer/documents/document-link.tsx";
import { documents } from "#renderer/documents/documents.ts";
import { formatDuration, second } from "#renderer/format-time.ts";
import { formatTokens } from "#renderer/format-tokens.ts";
import { useStore } from "#renderer/store.ts";

interface Look {
  icon: IconSvgElement;
  doing: ReactNode;
  did: ReactNode;
  summarize: (count: number) => string;
}

type ActionStep = ToolStep | CompactionStep;

interface Names {
  document: (id: string) => ReactNode;
  campaign: (id: string) => string;
  image: (id: string) => string;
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
      const name = names.document(step.id);
      return {
        icon: FileTextIcon,
        doing: <>Reading {name}</>,
        did: <>Read {name}</>,
        summarize: (count) => `read ${countOf(count, "document")}`,
      };
    }
    case "EditDocument": {
      const name = names.document(step.id);
      return {
        icon: PencilEdit02Icon,
        doing: <>Waiting for your OK to edit {name}</>,
        did: step.status === "done" ? <>Edited {name}</> : <>Edit to {name}</>,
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
        icon: campaignIcon,
        doing: "Listing campaigns",
        did: "Listed campaigns",
        summarize: (count) => `listed campaigns${times(count)}`,
      };
    case "ReadCampaign": {
      const name = names.campaign(step.id);
      return {
        icon: campaignIcon,
        doing: `Reading ${name}`,
        did: `Read ${name}`,
        summarize: (count) => `read ${countOf(count, "campaign")}`,
      };
    }
    case "ReadCampaignMessages": {
      const which = step.before === undefined ? "the latest" : "earlier";
      const name = names.campaign(step.id);
      return {
        icon: campaignIcon,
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
    case "ViewImage": {
      const name = names.image(step.assetId);
      return {
        icon: ViewIcon,
        doing: `Looking at ${name}`,
        did: `Looked at ${name}`,
        summarize: (count) => `looked at ${countOf(count, "image")}`,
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

function nameAmong<Item extends { id: string }>(
  list: readonly Item[] | undefined,
  id: string,
  nameOf: (item: Item) => string,
  noun: string,
  article = "a",
) {
  if (!list) return `${article} ${noun}`;
  const item = list.find((known) => known.id === id);
  return item ? nameOf(item) : `a deleted ${noun}`;
}

function getCampaignName({ title }: { title: string }) {
  return title;
}

function getImageName({ name }: { name: string }) {
  return `“${name}”`;
}

function useNames(): Names {
  const documentList = useStore(documents);
  const campaignList = useStore(campaigns);
  const imageList = useStore(assets);
  return {
    document: (id) => nameAmong(documentList, id, getDocumentName, "document"),
    campaign: (id) => nameAmong(campaignList, id, getCampaignName, "campaign"),
    image: (id) => nameAmong(imageList, id, getImageName, "image", "an"),
  };
}

const longStep = 10 * second;

function StepTime({ ms }: { ms: number | null }) {
  if (ms === null || ms < second) return null;
  const hidden = ms < longStep;
  return (
    <span
      className={`shrink-0 tabular-nums ${hidden ? "opacity-0 transition-opacity group-hover/step:opacity-100 group-has-focus-visible/step:opacity-100" : ""}`}
    >
      {formatDuration(ms)}
    </span>
  );
}

function LiveStepTime({ since }: { since: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), second);
    return () => clearInterval(timer);
  }, []);
  const ms = now - since;
  return ms >= longStep && <span className="shrink-0 tabular-nums">{formatDuration(ms)}</span>;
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

const InToggle = createContext(false);

function StepLine({ icon, children }: { icon: IconSvgElement; children: ReactNode }) {
  const inToggle = use(InToggle);
  const Line = inToggle ? "span" : "div";
  return (
    <Line className="flex text-muted transition-colors group-hover/toggle:text-foreground group-focus-visible/toggle:text-foreground">
      <span className="grid h-lh w-step-indent shrink-0 items-center *:col-start-1 *:row-start-1 *:size-step-icon">
        <HugeiconsIcon
          icon={icon}
          className={
            inToggle
              ? "transition-opacity group-hover/toggle:opacity-0 group-focus-visible/toggle:opacity-0 group-data-panel-open/open-arrow:opacity-0"
              : undefined
          }
        />
        {inToggle && (
          <HugeiconsIcon
            icon={ArrowRight01Icon}
            className="opacity-0 transition group-hover/toggle:opacity-100 group-focus-visible/toggle:opacity-100 group-data-panel-open/open-arrow:opacity-100 group-data-panel-open/toggle:rotate-90"
          />
        )}
      </span>
      <Line className="flex min-w-0 grow items-baseline gap-2">{children}</Line>
    </Line>
  );
}

function StepLabel({ isRunning, children }: { isRunning: boolean; children: ReactNode }) {
  return (
    <span className={`shrink-0 ${isRunning ? "shimmer-text" : "opacity-70"}`}>{children}</span>
  );
}

const openStepIds = new Set<string>();

interface ToggleProps {
  id: string;
  line: ReactNode;
  showsArrowWhenOpen?: boolean;
  children: ReactNode;
}

function StepToggle({ id, line, showsArrowWhenOpen = false, children }: ToggleProps) {
  const holdTranscript = use(HoldTranscriptContext);

  function changeOpen(isOpen: boolean) {
    holdTranscript();
    if (isOpen) openStepIds.add(id);
    else openStepIds.delete(id);
  }

  return (
    <Collapsible.Root defaultOpen={openStepIds.has(id)} onOpenChange={changeOpen}>
      <Collapsible.Trigger
        className={`group/toggle block max-w-full rounded-md text-left select-none ${showsArrowWhenOpen ? "group/open-arrow" : ""}`}
      >
        <InToggle value>{line}</InToggle>
      </Collapsible.Trigger>
      <Collapsible.Panel>{children}</Collapsible.Panel>
    </Collapsible.Root>
  );
}

function ThoughtLine({
  id,
  step,
  isThinking,
}: {
  id: string;
  step: ThoughtStep;
  isThinking: boolean;
}) {
  return (
    <StepToggle
      id={id}
      line={
        <StepLine icon={Brain03Icon}>
          <StepLabel isRunning={isThinking}>{isThinking ? "Thinking" : "Thought"}</StepLabel>
          <span className="truncate group-data-panel-open/toggle:hidden">
            {previewOf(step.text, "start")}
          </span>
          {!isThinking && <StepTime ms={step.tookMs} />}
        </StepLine>
      }
    >
      <div className="mt-1 ml-step-indent chat-text text-muted select-text">
        <Markdown text={step.text} renderLink={renderDocumentLink} />
      </div>
    </StepToggle>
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
  const { icon, doing, did } = lookOf(step, useNames());
  const outcome = isStopped && step.status === "running" ? "stopped" : step.status;
  return (
    <StepLine icon={icon}>
      {outcome === "running" ? (
        <span className="truncate shimmer-text">{doing}…</span>
      ) : (
        <span className="truncate">{did}</span>
      )}
      <StepDetail step={step} />
      {outcome !== "running" && outcome !== "done" && (
        <span className={`shrink-0 ${outcome === "failed" ? "text-danger" : ""}`}>
          {outcomeLabels[outcome]}
        </span>
      )}
      {outcome !== "running" && <StepTime ms={step.tookMs} />}
    </StepLine>
  );
}

function ActiveStep({ step }: { step: ReplyStep }) {
  const names = useNames();
  if (isThought(step)) {
    return (
      <StepLine icon={Brain03Icon}>
        <span className="shrink-0 shimmer-text">Thinking…</span>
        <span className="truncate opacity-70 group-data-panel-open/toggle:hidden">
          {previewOf(step.text, "end")}
        </span>
        <LiveStepTime since={step.startedAt} />
      </StepLine>
    );
  }
  const { icon, doing } = lookOf(step, names);
  return (
    <StepLine icon={icon}>
      <span className="truncate shimmer-text">{doing}…</span>
      <LiveStepTime since={step.startedAt} />
    </StepLine>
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

function Summary({ steps }: { steps: readonly ReplyStep[] }) {
  const names = useNames();
  const first = steps.find((step) => !isThought(step));
  return (
    <StepLine icon={first && !isThought(first) ? lookOf(first, names).icon : Brain03Icon}>
      <span className="truncate">{summarize(steps, names)}</span>
      <LineCounts {...lineCountsOf(steps.filter(isToolStep))} />
    </StepLine>
  );
}

function keyOf(step: ReplyStep, index: number) {
  if (isToolStep(step)) return step.callId;
  return `${step._tag}-${index}`;
}

interface TimelineProps {
  id: string;
  steps: readonly ReplyStep[];
  isStreaming: boolean;
  className?: string;
}

function StepTimeline({ id, steps, isStreaming, className }: TimelineProps) {
  return (
    <ol className={className}>
      {steps.map((step, index) => (
        <li key={keyOf(step, index)} className="group/step timeline-item min-w-0">
          {isThought(step) ? (
            <ThoughtLine
              id={`${id}-${index}`}
              step={step}
              isThinking={isStreaming && isStepRunning(step)}
            />
          ) : (
            <ActionLine step={step} isStopped={!isStreaming} />
          )}
        </li>
      ))}
    </ol>
  );
}

const chrome = "font-sans text-sm text-muted select-none";

interface Props {
  id: string;
  steps: readonly ReplyStep[];
  isStreaming: boolean;
}

export function Steps({ id, steps, isStreaming }: Props) {
  const active = isStreaming ? steps.findLast(isStepRunning) : undefined;

  if (!active && steps.length === 1) {
    return <StepTimeline id={id} steps={steps} isStreaming={isStreaming} className={chrome} />;
  }

  return (
    <div className={chrome}>
      <StepToggle
        id={id}
        showsArrowWhenOpen
        line={active ? <ActiveStep step={active} /> : <Summary steps={steps} />}
      >
        <StepTimeline
          id={id}
          steps={steps}
          isStreaming={isStreaming}
          className="mt-1 ml-step-indent"
        />
      </StepToggle>
    </div>
  );
}
