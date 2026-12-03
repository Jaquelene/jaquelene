import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import Edit03Icon from "@hugeicons-pro/core-stroke-rounded/Edit03Icon";
import Refresh01Icon from "@hugeicons-pro/core-stroke-rounded/Refresh01Icon";
import type { IconSvgElement } from "@hugeicons/react";
import { memo, use } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { HoldTranscriptContext } from "#renderer/chats/hold-transcript.ts";
import { ActionButton } from "#renderer/chats/message/action-button.tsx";

interface Props {
  message: ChatMessage;
  canRegenerate: boolean;
  onEdit: (messageId: string) => void;
  onRegenerate: (() => void) | undefined;
  onDelete: (messageId: string) => void;
  onSelectVersion: (messageId: string) => void;
}

export const MessageActions = memo(function MessageActions({
  message: { id, text, versionIds },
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
    <>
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
    </>
  );
});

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
