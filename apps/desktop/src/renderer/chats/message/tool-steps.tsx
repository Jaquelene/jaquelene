import CompassIcon from "@hugeicons-pro/core-stroke-rounded/CompassIcon";
import FilePlusIcon from "@hugeicons-pro/core-stroke-rounded/FilePlusIcon";
import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import Search01Icon from "@hugeicons-pro/core-stroke-rounded/Search01Icon";
import Wrench01Icon from "@hugeicons-pro/core-stroke-rounded/Wrench01Icon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { getDocumentName } from "#bridge/documents.ts";
import type { ToolStep } from "#bridge/tool-steps.ts";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
import { documents } from "#renderer/documents/documents.ts";
import { useStore } from "#renderer/store.ts";

function useStepLook(step: ToolStep): { icon: IconSvgElement; label: string } {
  const documentList = useStore(documents);
  const campaignList = useStore(campaigns);
  const campaignTitle = (campaignId: string) =>
    campaignList?.find(({ id }) => id === campaignId)?.title ?? "a deleted campaign";

  switch (step._tag) {
    case "SearchDocuments":
      return {
        icon: Search01Icon,
        label: step.query ? `Searched documents for “${step.query}”` : "Listed documents",
      };
    case "ReadDocument": {
      const document = documentList?.find(({ id }) => id === step.id);
      return {
        icon: FileTextIcon,
        label: `Read ${document ? getDocumentName(document) : "a deleted document"}`,
      };
    }
    case "EditDocument": {
      const document = documentList?.find(({ id }) => id === step.id);
      return {
        icon: PencilEdit02Icon,
        label: `Proposed an edit to ${document ? getDocumentName(document) : "a deleted document"}`,
      };
    }
    case "CreateDocument":
      return { icon: FilePlusIcon, label: `Proposed a new document, “${step.name}”` };
    case "ListCampaigns":
      return { icon: CompassIcon, label: "Listed campaigns" };
    case "ReadCampaign":
      return { icon: CompassIcon, label: `Read ${campaignTitle(step.id)}` };
    case "ReadCampaignMessages":
      return {
        icon: CompassIcon,
        label: `Read ${step.before === undefined ? "the latest" : "earlier"} messages in ${campaignTitle(step.id)}`,
      };
    case "SearchCampaign":
      return {
        icon: Search01Icon,
        label: `Searched ${campaignTitle(step.id)} for “${step.query}”`,
      };
    case "UnknownTool":
      return { icon: Wrench01Icon, label: `Used ${step.name}` };
  }
}

function Step({ step }: { step: ToolStep }) {
  const { icon, label } = useStepLook(step);
  return (
    <li className="flex min-w-0 items-center gap-2">
      <HugeiconsIcon icon={icon} className="size-4 shrink-0" />
      <span className="truncate">{label}</span>
      {step.failed && <span className="shrink-0 text-danger">Failed</span>}
    </li>
  );
}

export function ToolSteps({ steps }: { steps: readonly ToolStep[] }) {
  return (
    <ul aria-label="Tools used" className="grid gap-1 font-sans text-sm text-muted">
      {steps.map((step, index) => (
        <Step key={index} step={step} />
      ))}
    </ul>
  );
}
