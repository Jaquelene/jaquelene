import AiImageIcon from "@hugeicons-pro/core-stroke-rounded/AiImageIcon";
import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import Brain03Icon from "@hugeicons-pro/core-stroke-rounded/Brain03Icon";
import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import FilePlusIcon from "@hugeicons-pro/core-stroke-rounded/FilePlusIcon";
import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import FoldVerticalIcon from "@hugeicons-pro/core-stroke-rounded/FoldVerticalIcon";
import HandIcon from "@hugeicons-pro/core-stroke-rounded/HandIcon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import Search01Icon from "@hugeicons-pro/core-stroke-rounded/Search01Icon";
import ViewIcon from "@hugeicons-pro/core-stroke-rounded/ViewIcon";
import Wrench01Icon from "@hugeicons-pro/core-stroke-rounded/Wrench01Icon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Markdown, usePlainText } from "@jaquelene/markdown";
import { Collapsible } from "@jaquelene/ui/collapsible";
import { createContext, type ReactNode, use, useEffect, useState } from "react";
import { getDocumentName } from "#bridge/documents.ts";
import { getImageName } from "#bridge/images.ts";
import { getScenarioTitle } from "#bridge/scenarios.ts";
import {
  type CompactionStep,
  isStepRunning,
  isThought,
  isToolStep,
  type ReplyStep,
  type ThoughtStep,
  type ToolStep,
} from "#bridge/steps.ts";
import { useAwaitsApproval } from "#renderer/assistant/approvals.ts";
import { campaignIcon } from "#renderer/campaigns/campaign-icon.ts";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
import { HoldTranscriptContext } from "#renderer/chats/hold-transcript.ts";
import { renderDocumentLink } from "#renderer/documents/document-link.tsx";
import { documents } from "#renderer/documents/documents.ts";
import { formatDuration, second } from "#renderer/format-time.ts";
import { formatTokens } from "#renderer/format-tokens.ts";
import { imageFiles } from "#renderer/images/images.ts";
import { scenarioIcon } from "#renderer/scenarios/scenario-icon.ts";
import { scenarios } from "#renderer/scenarios/scenarios.ts";
import { useStore } from "#renderer/store.ts";

interface Look {
  icon: IconSvgElement;
  doing: string;
  did: string;
  summarize: (count: number) => string;
  waiting?: string;
}

type ActionStep = ToolStep | CompactionStep;

interface Names {
  document: (id: string) => string;
  scenario: (id: string) => string;
  campaign: (id: string) => string;
  file: (id: string) => string;
}

function quote(text: string) {
  return `“${text}”`;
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
    case "SearchFiles": {
      const what = step.query ? `files for ${quote(step.query)}` : null;
      return {
        icon: Search01Icon,
        doing: what ? `Searching ${what}` : "Listing files",
        did: what ? `Searched ${what}` : "Listed files",
        summarize: (count) => `searched files${times(count)}`,
      };
    }
    case "ReadFile": {
      const name = names.file(step.id);
      const summarize = (count: number) => `read ${countOf(count, "file")}`;
      return step.kind === "image"
        ? { icon: ViewIcon, doing: `Looking at ${name}`, did: `Looked at ${name}`, summarize }
        : { icon: FileTextIcon, doing: `Reading ${name}`, did: `Read ${name}`, summarize };
    }
    case "ReadDocument": {
      const name = names.document(step.id);
      return {
        icon: FileTextIcon,
        doing: `Reading ${name}`,
        did: `Read ${name}`,
        summarize: (count) => `read ${countOf(count, "document")}`,
      };
    }
    case "EditDocument": {
      const name = names.document(step.id);
      return {
        icon: PencilEdit02Icon,
        doing: `Editing ${name}`,
        did: step.status === "done" ? `Edited ${name}` : `Edit to ${name}`,
        summarize: (count) => `proposed ${countOf(count, "edit")}`,
        waiting: `Waiting for your OK to edit ${name}`,
      };
    }
    case "CreateDocument": {
      const name = quote(getDocumentName(step));
      return {
        icon: FilePlusIcon,
        doing: `Creating ${name}`,
        did: step.status === "done" ? `Created ${name}` : `New document ${name}`,
        summarize: (count) => `proposed ${countOf(count, "new document")}`,
        waiting: `Waiting for your OK to create ${name}`,
      };
    }
    case "ListScenarios":
      return {
        icon: scenarioIcon,
        doing: "Listing scenarios",
        did: "Listed scenarios",
        summarize: (count) => `listed scenarios${times(count)}`,
      };
    case "ReadScenario": {
      const name = names.scenario(step.id);
      return {
        icon: scenarioIcon,
        doing: `Reading ${name}`,
        did: `Read ${name}`,
        summarize: (count) => `read ${countOf(count, "scenario")}`,
      };
    }
    case "EditScenario": {
      const name = names.scenario(step.id);
      return {
        icon: PencilEdit02Icon,
        doing: `Editing ${name}`,
        did: step.status === "done" ? `Edited ${name}` : `Edit to ${name}`,
        summarize: (count) => `proposed ${countOf(count, "scenario edit")}`,
        waiting: `Waiting for your OK to edit ${name}`,
      };
    }
    case "CreateScenario": {
      const name = quote(getScenarioTitle(step));
      return {
        icon: scenarioIcon,
        doing: `Creating ${name}`,
        did: step.status === "done" ? `Created ${name}` : `New scenario ${name}`,
        summarize: (count) => `proposed ${countOf(count, "new scenario")}`,
        waiting: `Waiting for your OK to create ${name}`,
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
      const what = `${names.campaign(step.id)} for ${quote(step.query)}`;
      return {
        icon: Search01Icon,
        doing: `Searching ${what}`,
        did: `Searched ${what}`,
        summarize: (count) => `searched campaigns${times(count)}`,
      };
    }
    case "GenerateImage": {
      const name = step.aspectRatio
        ? `${quote(step.name)} (${step.aspectRatio})`
        : quote(step.name);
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
  return item ? quote(nameOf(item)) : `a deleted ${noun}`;
}

function useNames(): Names {
  const documentList = useStore(documents);
  const scenarioList = useStore(scenarios);
  const campaignList = useStore(campaigns);
  const imageList = useStore(imageFiles);
  const fileList = documentList &&
    imageList && [
      ...documentList.map((document) => ({ id: document.id, name: getDocumentName(document) })),
      ...imageList.map((image) => ({ id: image.id, name: getImageName(image) })),
    ];
  return {
    document: (id) => nameAmong(documentList, id, getDocumentName, "document"),
    scenario: (id) => nameAmong(scenarioList, id, getScenarioTitle, "scenario"),
    campaign: (id) => nameAmong(campaignList, id, ({ title }) => title, "campaign"),
    file: (id) => nameAmong(fileList, id, ({ name }) => name, "file"),
  };
}

const longStep = 10 * second;

function StepTime({ step, isRunning }: { step: ReplyStep; isRunning: boolean }) {
  if (isRunning) return <LiveStepTime since={step.startedAt} />;
  const ms = step.tookMs;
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

function previewOf(text: string, from: "start" | "end") {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");
  return (from === "start" ? lines[0] : lines.at(-1)) ?? "";
}

const InToggle = createContext(false);

interface LineProps {
  icon: IconSvgElement;
  iconColor?: string;
  isEmphasized?: boolean;
  children: ReactNode;
}

function StepLine({ icon, iconColor = "", isEmphasized = false, children }: LineProps) {
  const inToggle = use(InToggle);
  const Line = inToggle ? "span" : "div";
  return (
    <Line
      className={`flex transition-colors group-hover/collapsible:text-foreground group-focus-visible/collapsible:text-foreground ${isEmphasized ? "text-foreground" : "text-muted"}`}
    >
      <span className="grid h-lh w-step-indent shrink-0 items-center *:col-start-1 *:row-start-1 *:size-step-icon">
        <HugeiconsIcon
          icon={icon}
          className={`${iconColor} ${inToggle ? "transition-opacity group-hover/collapsible:opacity-0 group-focus-visible/collapsible:opacity-0 group-data-panel-open/open-arrow:opacity-0" : ""}`}
        />
        {inToggle && (
          <Collapsible.Indicator className="opacity-0 group-hover/collapsible:opacity-100 group-focus-visible/collapsible:opacity-100 group-data-panel-open/open-arrow:opacity-100">
            <HugeiconsIcon icon={ArrowRight01Icon} className="size-full" />
          </Collapsible.Indicator>
        )}
      </span>
      <Line className="flex min-w-0 grow items-baseline gap-2">{children}</Line>
    </Line>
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
        className={`block max-w-full rounded-md text-left ${showsArrowWhenOpen ? "group/open-arrow" : ""}`}
      >
        <InToggle value>{line}</InToggle>
      </Collapsible.Trigger>
      <Collapsible.Panel>{children}</Collapsible.Panel>
    </Collapsible.Root>
  );
}

interface ThoughtProps {
  step: ThoughtStep;
  isThinking: boolean;
}

function ThoughtSummary({ step, isThinking }: ThoughtProps) {
  const plainText = usePlainText(step.text, isThinking);

  return (
    <StepLine icon={Brain03Icon}>
      {isThinking ? (
        <span className="shrink-0 shimmer-text">Thinking…</span>
      ) : (
        <span className="shrink-0 opacity-70">Thought</span>
      )}
      <span className="truncate group-data-panel-open/collapsible:hidden">
        {previewOf(plainText, isThinking ? "end" : "start")}
      </span>
      <StepTime step={step} isRunning={isThinking} />
    </StepLine>
  );
}

function ThoughtLine({ id, step, isThinking }: ThoughtProps & { id: string }) {
  return (
    <StepToggle id={id} line={<ThoughtSummary step={step} isThinking={isThinking} />}>
      <div className="mt-1 ml-step-indent chat-text select-text">
        <Markdown text={step.text} isUnfinished={isThinking} renderLink={renderDocumentLink} />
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

type Status = ActionStep["status"] | "stopped" | "waiting";

interface StatusLook {
  icon?: IconSvgElement;
  iconColor?: string;
  label?: string;
  isEmphasized?: boolean;
}

const statusLooks: Partial<Record<Status, StatusLook>> = {
  waiting: { icon: HandIcon, isEmphasized: true },
  failed: { icon: Cancel01Icon, iconColor: "text-danger", label: "Failed" },
  declined: { label: "Declined" },
  blocked: { label: "Blocked" },
  stopped: { label: "Stopped" },
};

function statusOf(step: ActionStep, isStopped: boolean, awaitsApproval: boolean): Status {
  if (step.status !== "running") return step.status;
  if (isStopped) return "stopped";
  return awaitsApproval ? "waiting" : "running";
}

function textOf(look: Look, status: Status) {
  if (status === "running") return `${look.doing}…`;
  if (status === "waiting") return `${look.waiting ?? look.doing}…`;
  return look.did;
}

function ActionLine({ step, isStopped }: { step: ActionStep; isStopped: boolean }) {
  const look = lookOf(step, useNames());
  const status = statusOf(step, isStopped, useAwaitsApproval(step));
  const { icon, iconColor, label, isEmphasized } = statusLooks[status] ?? {};
  return (
    <StepLine icon={icon ?? look.icon} iconColor={iconColor} isEmphasized={isEmphasized}>
      <span className={`truncate ${status === "running" ? "shimmer-text" : ""}`}>
        {textOf(look, status)}
      </span>
      <StepDetail step={step} />
      {label && <span className={icon ? "sr-only" : "shrink-0"}>{label}</span>}
      {status !== "waiting" && <StepTime step={step} isRunning={status === "running"} />}
    </StepLine>
  );
}

function ActiveStep({ step }: { step: ReplyStep }) {
  return isThought(step) ? (
    <ThoughtSummary step={step} isThinking />
  ) : (
    <ActionLine step={step} isStopped={false} />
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
  const first = steps.find((step): step is ActionStep => !isThought(step));
  return (
    <StepLine icon={first ? lookOf(first, names).icon : Brain03Icon}>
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
