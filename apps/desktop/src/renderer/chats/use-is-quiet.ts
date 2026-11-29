import { useEffect, useState } from "react";

const quietMs = 800;

export function useIsQuiet(text: string) {
  const [quietText, setQuietText] = useState<string>();

  useEffect(() => {
    const timer = setTimeout(() => setQuietText(text), quietMs);
    return () => clearTimeout(timer);
  }, [text]);

  return quietText === text;
}
