import ArrowLeft02Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft02Icon";
import ArrowRight02Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { useRouter } from "@tanstack/react-router";
import { useSyncExternalStore } from "react";

function subscribe(listener: () => void) {
  navigation.addEventListener("currententrychange", listener);
  return () => navigation.removeEventListener("currententrychange", listener);
}

export function HistoryControls() {
  const { history } = useRouter();
  const canGoBack = useSyncExternalStore(subscribe, () => navigation.canGoBack);
  const canGoForward = useSyncExternalStore(subscribe, () => navigation.canGoForward);

  return (
    <div role="group" aria-label="History" className="flex">
      <Tooltip.Root>
        <Tooltip.Trigger
          render={
            <IconButton
              aria-label="Back"
              disabled={!canGoBack}
              focusableWhenDisabled
              onClick={() => history.back()}
            />
          }
        >
          <HugeiconsIcon icon={ArrowLeft02Icon} />
        </Tooltip.Trigger>
        <Tooltip.Content side="bottom">Back</Tooltip.Content>
      </Tooltip.Root>
      <Tooltip.Root>
        <Tooltip.Trigger
          render={
            <IconButton
              aria-label="Forward"
              disabled={!canGoForward}
              focusableWhenDisabled
              onClick={() => history.forward()}
            />
          }
        >
          <HugeiconsIcon icon={ArrowRight02Icon} />
        </Tooltip.Trigger>
        <Tooltip.Content side="bottom">Forward</Tooltip.Content>
      </Tooltip.Root>
    </div>
  );
}
