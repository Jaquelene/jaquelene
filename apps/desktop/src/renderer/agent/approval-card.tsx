import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import FilePlusIcon from "@hugeicons-pro/core-stroke-rounded/FilePlusIcon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Menu } from "@jaquelene/ui/menu";
import { toasts } from "@jaquelene/ui/toast";
import { useState } from "react";
import type { Approval, ApprovalAction } from "#bridge/approvals.ts";
import { getDocumentName } from "#bridge/documents.ts";
import { accessLevel } from "#renderer/agent/access-level.ts";
import { DocumentChanges } from "#renderer/agent/document-changes.tsx";
import { callBackend } from "#renderer/backend/client.ts";
import { saveDocuments } from "#renderer/documents/documents.ts";

function describe(action: ApprovalAction) {
  if (action._tag === "EditDocument") {
    const { name, before, after } = action;
    return {
      icon: PencilEdit02Icon,
      title: `Edit ${getDocumentName({ name })}?`,
      before,
      after,
    };
  }
  return {
    icon: FilePlusIcon,
    title: `Create “${getDocumentName(action)}”?`,
    before: "",
    after: action.text,
  };
}

export function ApprovalCard({ approval }: { approval: Approval }) {
  const [showsChanges, setShowsChanges] = useState(false);
  const [isAnswering, setIsAnswering] = useState(false);
  const { icon, title, before, after } = describe(approval.action);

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
    <section aria-label="Needs your OK" className="grid w-full gap-2 py-1">
      <header className="flex min-w-0 items-center gap-2">
        <HugeiconsIcon icon={icon} className="size-4 shrink-0 text-muted" />
        <h3 className="truncate font-medium">{title}</h3>
      </header>
      {showsChanges && <DocumentChanges before={before} after={after} />}
      <footer className="flex items-center gap-1">
        <Button variant="ghost" className="-ml-2.5" onClick={() => setShowsChanges(!showsChanges)}>
          {showsChanges ? "Hide changes" : "Show changes"}
        </Button>
        <Button disabled={isAnswering} className="ml-auto" onClick={() => void answer(false)}>
          Don’t allow
        </Button>
        <div className="flex">
          <Button
            disabled={isAnswering}
            className="rounded-r-none bg-accent text-on-accent"
            onClick={() => void answer(true)}
          >
            Allow
          </Button>
          <Menu.Root>
            <Menu.Trigger
              disabled={isAnswering}
              aria-label="More ways to allow"
              render={
                <Button className="rounded-l-none border-l border-on-accent/20 bg-accent px-1.5 text-on-accent" />
              }
            >
              <HugeiconsIcon icon={ArrowDown01Icon} />
            </Menu.Trigger>
            <Menu.Content align="end">
              <Menu.Item
                onClick={() => {
                  accessLevel.set("edit");
                  void answer(true);
                }}
              >
                Always allow edits
              </Menu.Item>
            </Menu.Content>
          </Menu.Root>
        </div>
      </footer>
    </section>
  );
}
