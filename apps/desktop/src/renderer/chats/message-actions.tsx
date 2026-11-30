import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import Edit03Icon from "@hugeicons-pro/core-stroke-rounded/Edit03Icon";
import Refresh01Icon from "@hugeicons-pro/core-stroke-rounded/Refresh01Icon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { type ComponentProps, memo, use } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { HoldTranscriptContext } from "#renderer/chats/hold-transcript.ts";

interface Props {
  message: ChatMessage;
  canRegenerate: boolean;
  onEdit: (messageId: string) => void;
  onRegenerate: (() => void) | undefined;
  onDelete: (messageId: string) => void;
  onSelectVersion: (messageId: string) => void;
}

export const MessageActions = memo(function MessageActions({
  message: { id, role, text, versionIds },
  canRegenerate,
  onEdit,
  onRegenerate,
  onDelete,
  onSelectVersion,
}: Props) {
  const holdTranscript = use(HoldTranscriptContext);

  function edit() {
    holdTranscript();
    onEdit(id);
  }

  return (
    <div
      className={`absolute top-full right-0 flex items-center gap-1 pt-2 text-muted opacity-0 transition-opacity group-hover/message:opacity-100 focus-within:opacity-100 ${role === "user" ? "left-0 justify-end" : "-left-1"}`}
    >
      {text !== "" && <ActionButton label="Edit" icon={Edit03Icon} onClick={edit} />}
      {canRegenerate && (
        <ActionButton
          label="Regenerate"
          icon={Refresh01Icon}
          disabled={!onRegenerate}
          onClick={onRegenerate}
        />
      )}
      <ActionButton label="Delete from here" icon={Delete02Icon} onClick={() => onDelete(id)} />
      {canRegenerate && versionIds.length > 1 && (
        <VersionSwitcher id={id} versionIds={versionIds} onSelect={onSelectVersion} />
      )}
    </div>
  );
});

interface ActionButtonProps extends Omit<ComponentProps<typeof TooltipButton>, "children"> {
  icon: IconSvgElement;
}

function ActionButton({ icon, ...props }: ActionButtonProps) {
  return (
    <TooltipButton {...props} side="bottom" className="size-6 [&_svg]:size-3.5">
      <HugeiconsIcon icon={icon} />
    </TooltipButton>
  );
}

interface VersionSwitcherProps {
  id: string;
  versionIds: readonly string[];
  onSelect: (messageId: string) => void;
}

function VersionSwitcher({ id, versionIds, onSelect }: VersionSwitcherProps) {
  const index = versionIds.indexOf(id);

  return (
    <div role="group" aria-label="Reply versions" className="flex items-center">
      <VersionButton
        label="Previous version"
        icon={ArrowLeft01Icon}
        versionId={versionIds[index - 1]}
        onSelect={onSelect}
      />
      <span role="status" className="px-1 tabular-nums">
        <span className="sr-only">Version </span>
        {index + 1}
        <span aria-hidden> / </span>
        <span className="sr-only"> of </span>
        {versionIds.length}
      </span>
      <VersionButton
        label="Next version"
        icon={ArrowRight01Icon}
        versionId={versionIds[index + 1]}
        onSelect={onSelect}
      />
    </div>
  );
}

interface VersionButtonProps {
  label: string;
  icon: IconSvgElement;
  versionId: string | undefined;
  onSelect: (messageId: string) => void;
}

function VersionButton({ label, icon, versionId, onSelect }: VersionButtonProps) {
  return (
    <ActionButton
      label={label}
      icon={icon}
      disabled={!versionId}
      focusableWhenDisabled
      onClick={versionId ? () => onSelect(versionId) : undefined}
    />
  );
}
