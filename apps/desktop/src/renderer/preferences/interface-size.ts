import { Schema } from "effect";
import { useLayoutEffect } from "react";
import { zoomChannel, zoomStepChannel } from "#bridge/channel.ts";
import { displaySettings, InterfaceSize } from "#bridge/display.ts";
import { ZoomStep } from "#bridge/zoom.ts";
import { settingStore } from "#renderer/settings/setting-store.ts";
import { useStore } from "#renderer/store.ts";
import { useMenuCommand } from "#renderer/use-menu-command.ts";

const isZoomStep = Schema.is(ZoomStep);

export const interfaceSize = settingStore(displaySettings.interfaceSize);

function stepSize(size: InterfaceSize, step: ZoomStep) {
  if (step === "reset") return displaySettings.interfaceSize.default;
  const sizes = InterfaceSize.literals;
  return sizes[sizes.indexOf(size) + (step === "in" ? 1 : -1)] ?? size;
}

export function useApplyInterfaceSize() {
  const size = useStore(interfaceSize);

  useLayoutEffect(() => {
    window.postMessage({ type: zoomChannel, factor: Number(size) / 100 }, "*");
  }, [size]);

  useMenuCommand(zoomStepChannel, (step) => {
    if (isZoomStep(step)) interfaceSize.set(stepSize(interfaceSize.get(), step));
  });
}
