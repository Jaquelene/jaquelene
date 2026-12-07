import { type RefObject, useCallback, useState } from "react";

export function useElementWidth<T extends HTMLElement>(elementRef?: RefObject<T | null>) {
  const [width, setWidth] = useState(0);

  const ref = useCallback(
    (target: T | null) => {
      if (!target) return;
      if (elementRef) elementRef.current = target;
      const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0));
      observer.observe(target);
      return () => {
        observer.disconnect();
        if (elementRef) elementRef.current = null;
      };
    },
    [elementRef],
  );

  return { ref, width };
}
