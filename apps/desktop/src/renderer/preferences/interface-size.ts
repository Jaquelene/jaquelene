import { Schema } from "effect";
import { useLayoutEffect } from "react";
import { zoomChannel, zoomStepChannel } from "#bridge/channel.ts";
import { displaySettings, InterfaceSize } from "#bridge/display.ts";
import { ZoomStep } from "#bridge/zoom.ts";
import { globalSettings, useSetting } from "#renderer/settings/settings-scope.tsx";
import { useMenuCommand } from "#renderer/use-menu-command.ts";

const isZoomStep = Schema.is(ZoomStep);

function stepSize(size: InterfaceSize, step: ZoomStep) {
  if (step === "reset") return displaySettings.interfaceSize.default;
  const sizes = InterfaceSize.literals;
  return sizes[sizes.indexOf(size) + (step === "in" ? 1 : -1)] ?? size;
}

export function useApplyInterfaceSize() {
  const size = useSetting(displaySettings.interfaceSize).value;

  useLayoutEffect(() => {
    window.postMessage({ type: zoomChannel, factor: Number(size) / 100 }, "*");
  }, [size]);

  useMenuCommand(zoomStepChannel, (step) => {
    if (!isZoomStep(step)) return;
    const setting = displaySettings.interfaceSize;
    globalSettings.set(setting, stepSize(globalSettings.get(setting), step));
  });
}
