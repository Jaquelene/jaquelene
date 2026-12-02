import { Schema } from "effect";
import { useEffect, useLayoutEffect } from "react";
import { zoomChannel, zoomStepChannel } from "#bridge/channel.ts";
import { ZoomStep } from "#bridge/zoom.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { useStore } from "#renderer/store.ts";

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

  useEffect(() => {
    function onMessage({ source, data }: MessageEvent) {
      if (source !== window || data?.type !== zoomStepChannel || !isZoomStep(data.step)) return;
      interfaceSize.set(stepSize(interfaceSize.get(), data.step));
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
}
