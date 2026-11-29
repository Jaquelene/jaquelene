import ArrowLeft02Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft02Icon";
import ArrowRight02Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight02Icon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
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

function HistoryButton({ icon, ...props }: HistoryButtonProps) {
  return (
    <TooltipButton side="bottom" focusableWhenDisabled {...props}>
      <HugeiconsIcon icon={icon} />
    </TooltipButton>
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
