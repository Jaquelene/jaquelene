import { type KeyboardEvent, type MouseEvent, type PointerEvent, useEffect, useRef } from "react";
import { isPressKey } from "#ui/press-key.ts";

const holdDuration = 700;
const rewindRate = -4;

export function useHold() {
  const fill = useRef<HTMLSpanElement>(null);
  const hold = useRef<Animation>(undefined);

  useEffect(() => () => hold.current?.cancel(), []);

  function press(button: HTMLButtonElement) {
    if (hold.current) {
      hold.current.updatePlaybackRate(1);
      return;
    }
    const animation = fill.current?.animate(
      { scale: ["0 1", "1 1"] },
      { duration: holdDuration, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "both" },
    );
    if (!animation) return;
    hold.current = animation;
    animation.onfinish = () => {
      hold.current = undefined;
      if (animation.currentTime === holdDuration) button.click();
      else animation.cancel();
    };
  }

  function release() {
    hold.current?.updatePlaybackRate(rewindRate);
  }

  const handlers = {
    onPointerDown(event: PointerEvent<HTMLButtonElement>) {
      if (event.button === 0) press(event.currentTarget);
    },
    onPointerUp: release,
    onPointerLeave: release,
    onPointerCancel: release,
    onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
      if (!isPressKey(event.key)) {
        release();
        return;
      }
      event.preventDefault();
      if (!event.repeat) press(event.currentTarget);
    },
    onKeyUp(event: KeyboardEvent<HTMLButtonElement>) {
      event.preventDefault();
      release();
    },
    onBlur: release,
    onContextMenu(event: MouseEvent) {
      event.preventDefault();
    },
  };

  return { fill, handlers };
}
