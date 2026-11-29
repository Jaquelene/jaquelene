import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import Refresh01Icon from "@hugeicons-pro/core-stroke-rounded/Refresh01Icon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import type { ChatMessage } from "#bridge/chats.ts";

interface Props {
  reply: ChatMessage;
  onRetry: (() => void) | undefined;
  onSelectVersion: (messageId: string) => void;
}

export function ReplyActions({ reply, onRetry, onSelectVersion }: Props) {
  return (
    <div className="mt-2 -ml-1.5 flex h-7 items-center gap-1 text-muted">
      {reply.status !== "streaming" && (
        <>
          <TooltipButton label="Retry" disabled={!onRetry} onClick={onRetry}>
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

  function renderButton(label: string, icon: IconSvgElement, targetIndex: number) {
    const targetId = versionIds[targetIndex];
    return (
      <TooltipButton
        label={label}
        disabled={!targetId}
        focusableWhenDisabled
        onClick={targetId ? () => onSelect(targetId) : undefined}
      >
        <HugeiconsIcon icon={icon} />
      </TooltipButton>
    );
  }

  return (
    <div role="group" aria-label="Reply versions" className="flex items-center">
      {renderButton("Previous version", ArrowLeft01Icon, index - 1)}
      <span role="status" className="px-1 tabular-nums">
        <span className="sr-only">Version </span>
        {index + 1}
        <span aria-hidden> / </span>
        <span className="sr-only"> of </span>
        {versionIds.length}
      </span>
      {renderButton("Next version", ArrowRight01Icon, index + 1)}
    </div>
  );
}
