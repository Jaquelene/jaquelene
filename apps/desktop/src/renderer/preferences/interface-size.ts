import { Schema } from "effect";
import { useLayoutEffect } from "react";
import { zoomChannel, zoomStepChannel } from "#bridge/channel.ts";
import { ZoomStep } from "#bridge/zoom.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { useStore } from "#renderer/store.ts";
import { useMenuCommand } from "#renderer/use-menu-command.ts";

export const InterfaceSize = Schema.Literals([
  "80",
  "90",
  "100",
  "110",
  "120",
  "130",
  "150",
  "175",
  "200",
]);
export type InterfaceSize = typeof InterfaceSize.Type;

const defaultSize: InterfaceSize = "100";
const isZoomStep = Schema.is(ZoomStep);

export const interfaceSize = createPreference(
  "appearance.interfaceSize",
  InterfaceSize,
  defaultSize,
);

function stepSize(size: InterfaceSize, step: ZoomStep) {
  if (step === "reset") return defaultSize;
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
