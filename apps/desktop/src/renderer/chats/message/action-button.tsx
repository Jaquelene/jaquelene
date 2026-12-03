import Copy01Icon from "@hugeicons-pro/core-stroke-rounded/Copy01Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { toasts } from "@jaquelene/ui/toast";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { type ComponentProps, useEffect, useState } from "react";

const copiedFor = 1500;

interface Props extends Omit<ComponentProps<typeof TooltipButton>, "children"> {
  icon: IconSvgElement;
}

export function ActionButton({ icon, ...props }: Props) {
  return (
    <TooltipButton {...props} side="bottom" className="size-6 [&_svg]:size-3.5">
      <HugeiconsIcon icon={icon} />
    </TooltipButton>
  );
}

interface CopyButtonProps {
  copy: () => Promise<void>;
  failure: string;
}

export function CopyButton({ copy, failure }: CopyButtonProps) {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setIsCopied(false), copiedFor);
    return () => clearTimeout(timer);
  }, [isCopied]);

  function onClick() {
    copy().then(
      () => setIsCopied(true),
      () => toasts.add({ title: failure }),
    );
  }

  return (
    <ActionButton
      label={isCopied ? "Copied" : "Copy"}
      icon={isCopied ? Tick02Icon : Copy01Icon}
      onClick={onClick}
    />
  );
}

export function renderCopyCodeButton(code: string) {
  return (
    <CopyButton copy={() => navigator.clipboard.writeText(code)} failure="Couldn’t copy the code" />
  );
}
