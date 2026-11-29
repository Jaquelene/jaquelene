import { useEffect, useState } from "react";
import type { ReleaseNotes } from "#bridge/release-notes.ts";
import { callBackend } from "#renderer/backend/client.ts";

export function getReleaseNotes(from: string, to: string, signal?: AbortSignal) {
  return callBackend((backend) => backend.GetReleaseNotes({ from, to }), signal);
}

export function useReleaseNotes(from: string, to: string) {
  const [notes, setNotes] = useState<ReleaseNotes | null>(null);

  useEffect(() => {
    if (!from) return;
    const request = new AbortController();
    getReleaseNotes(from, to, request.signal).then(setNotes, () => {});
    return () => request.abort();
  }, [from, to]);

  return notes?.from === from && notes.to === to ? notes : null;
}
