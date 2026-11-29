import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import Refresh01Icon from "@hugeicons-pro/core-stroke-rounded/Refresh01Icon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import type { ChatMessage } from "#bridge/chats.ts";

interface Props {
  reply: ChatMessage;
  onRegenerate: (() => void) | undefined;
  onSelectVersion: (messageId: string) => void;
}

export function ReplyActions({ reply, onRegenerate, onSelectVersion }: Props) {
  return (
    <div className="mt-2 -ml-1.5 flex h-7 items-center gap-1 text-muted opacity-0 transition-opacity group-hover/message:opacity-100 focus-within:opacity-100">
      {reply.status !== "streaming" && (
        <>
          <TooltipButton label="Regenerate" disabled={!onRegenerate} onClick={onRegenerate}>
            <HugeiconsIcon icon={Refresh01Icon} />
          </TooltipButton>
          {reply.versionIds.length > 1 && (
            <VersionSwitcher reply={reply} onSelect={onSelectVersion} />
          )}
        </>
      )}
    </div>
  );
}

interface VersionSwitcherProps {
  reply: ChatMessage;
  onSelect: (messageId: string) => void;
}

function VersionSwitcher({ reply: { id, versionIds }, onSelect }: VersionSwitcherProps) {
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
    <TooltipButton
      label={label}
      disabled={!versionId}
      focusableWhenDisabled
      onClick={versionId ? () => onSelect(versionId) : undefined}
    >
      <HugeiconsIcon icon={icon} />
    </TooltipButton>
  );
}
