import { useEffect, useRef, useState } from "react";

const catchUpMs = 160;

function isHighSurrogate(code: number) {
  return code >= 0xd800 && code <= 0xdbff;
}

export function useRevealedText(text: string) {
  const [length, setLength] = useState(text.length);
  const shown = useRef(length);

  useEffect(() => {
    let last = performance.now();
    let frame = requestAnimationFrame(function reveal(now) {
      const hidden = text.length - shown.current;
      if (hidden <= 0) return;

      const elapsed = Math.min(now - last, catchUpMs);
      let next = shown.current + Math.max(1, Math.round((hidden * elapsed) / catchUpMs));
      if (isHighSurrogate(text.charCodeAt(next - 1))) next += 1;
      shown.current = next;
      last = now;
      setLength(next);
      frame = requestAnimationFrame(reveal);
    });
    return () => cancelAnimationFrame(frame);
  }, [text]);

  return text.slice(0, length);
}
