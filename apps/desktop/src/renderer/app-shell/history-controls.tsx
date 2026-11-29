import ArrowLeft02Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft02Icon";
import ArrowRight02Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight02Icon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { useRouter } from "@tanstack/react-router";
import { useSyncExternalStore } from "react";

function subscribe(listener: () => void) {
  navigation.addEventListener("currententrychange", listener);
  return () => navigation.removeEventListener("currententrychange", listener);
}

interface HistoryButtonProps {
  label: string;
  icon: IconSvgElement;
  disabled: boolean;
  onClick: () => void;
}

function HistoryButton({ label, icon, ...props }: HistoryButtonProps) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={<IconButton aria-label={label} focusableWhenDisabled {...props} />}>
        <HugeiconsIcon icon={icon} />
      </Tooltip.Trigger>
      <Tooltip.Content side="bottom">{label}</Tooltip.Content>
    </Tooltip.Root>
  );
}

export function HistoryControls() {
  const { history } = useRouter();
  const canGoBack = useSyncExternalStore(subscribe, () => navigation.canGoBack);
  const canGoForward = useSyncExternalStore(subscribe, () => navigation.canGoForward);

  return (
    <div role="group" aria-label="History" className="flex">
      <HistoryButton
        label="Back"
        icon={ArrowLeft02Icon}
        disabled={!canGoBack}
        onClick={() => history.back()}
      />
      <HistoryButton
        label="Forward"
        icon={ArrowRight02Icon}
        disabled={!canGoForward}
        onClick={() => history.forward()}
      />
    </div>
  );
}
