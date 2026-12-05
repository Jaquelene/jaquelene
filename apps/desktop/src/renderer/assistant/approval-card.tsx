import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import FilePlusIcon from "@hugeicons-pro/core-stroke-rounded/FilePlusIcon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Menu } from "@jaquelene/ui/menu";
import { SmoothHeight } from "@jaquelene/ui/smooth-height";
import { toasts } from "@jaquelene/ui/toast";
import { useState } from "react";
import { type Approval, type ApprovalAction, assistantAccess } from "#bridge/approvals.ts";
import { getDocumentName } from "#bridge/documents.ts";
import { accessLevelLabels } from "#renderer/assistant/access-level.ts";
import { TextChanges } from "#renderer/assistant/text-changes.tsx";
import { callBackend } from "#renderer/backend/client.ts";
import { saveDocuments } from "#renderer/documents/documents.ts";
import { scenarioIcon } from "#renderer/scenarios/scenario-icon.ts";
import { globalSettings } from "#renderer/settings/settings-scope.tsx";

const editLook = { icon: PencilEdit02Icon, tile: "bg-accent/12 text-accent" };
const createTile = "bg-success/12 text-success";

function describe(action: ApprovalAction) {
  switch (action._tag) {
    case "EditDocument": {
      const { before, after } = action;
      return { ...editLook, title: `Edit “${getDocumentName(action)}”?`, before, after };
    }
    case "CreateDocument":
      return {
        icon: FilePlusIcon,
        tile: createTile,
        title: `Create “${getDocumentName(action)}”?`,
        before: "",
        after: action.text,
      };
    case "EditScenario": {
      const { title, before, after } = action;
      return { ...editLook, title: `Edit “${title}”?`, before, after };
    }
    case "CreateScenario":
      return {
        icon: scenarioIcon,
        tile: createTile,
        title: `Create “${action.title}”?`,
        before: "",
        after: action.text,
      };
  }
}

interface Props {
  approval: Approval;
  others: number;
}

export function ApprovalCard({ approval, others }: Props) {
  const [showsChanges, setShowsChanges] = useState(false);
  const [isAnswering, setIsAnswering] = useState(false);
  const { icon, tile, title, before, after } = describe(approval.action);

  async function answer(allow: boolean) {
    setIsAnswering(true);
    try {
      if (allow) await saveDocuments();
      await callBackend((backend) => backend.AnswerApproval({ id: approval.id, allow }));
    } catch {
      setIsAnswering(false);
      toasts.add({ title: allow ? "Couldn’t make this change" : "Couldn’t answer" });
    }
  }

  return (
    <section aria-label="Needs your OK" className="grid w-full gap-3 py-1.5">
      <header className="flex min-w-0 items-center gap-3">
        <span className={`flex size-8 shrink-0 items-center justify-center rounded-md ${tile}`}>
          <HugeiconsIcon icon={icon} className="size-4.5" />
        </span>
        <h3 className="min-w-0 flex-1 truncate font-medium">{title}</h3>
        {others > 0 && <span className="shrink-0 text-muted">{others} more waiting</span>}
      </header>
      <SmoothHeight trigger={showsChanges}>
        {showsChanges && <TextChanges before={before} after={after} />}
      </SmoothHeight>
      <footer className="flex items-center gap-1">
        <Button aria-expanded={showsChanges} onClick={() => setShowsChanges(!showsChanges)}>
          {showsChanges ? "Hide changes" : "Show changes"}
        </Button>
        <Button
          variant="ghost"
          disabled={isAnswering}
          className="ml-auto"
          onClick={() => void answer(false)}
        >
          Don’t allow
        </Button>
        <div className="flex">
          <Button
            disabled={isAnswering}
            className="relative rounded-r-none focus-visible:z-1"
            onClick={() => void answer(true)}
          >
            Allow
          </Button>
          <Menu.Root>
            <Menu.Trigger
              disabled={isAnswering}
              aria-label="More ways to allow"
              render={
                <Button className="relative -ml-px rounded-l-none px-1.5 focus-visible:z-1" />
              }
            >
              <HugeiconsIcon icon={ArrowDown01Icon} className="text-muted" />
            </Menu.Trigger>
            <Menu.Content align="end">
              <Menu.Item onClick={() => globalSettings.set(assistantAccess, "edit")}>
                <HugeiconsIcon icon={PencilEdit02Icon} />
                {accessLevelLabels.edit} in all chats
              </Menu.Item>
            </Menu.Content>
          </Menu.Root>
        </div>
      </footer>
    </section>
  );
}
