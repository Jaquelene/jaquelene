import { Markdown } from "@jaquelene/markdown";
import { useEffect, useState } from "react";
import { replaceNoteLinks } from "#bridge/notes.ts";
import { loadNote, notes } from "#renderer/notes/notes.ts";
import { useStore } from "#renderer/store.ts";

const excerptLength = 300;

export function NoteExcerpt({ noteId }: { noteId: string }) {
  const namedNotes = useStore(notes) ?? [];
  const [text, setText] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    loadNote(noteId, controller.signal).then(
      (note) => setText(note?.get().text ?? ""),
      () => undefined,
    );
    return () => controller.abort();
  }, [noteId]);

  const excerpt = replaceNoteLinks(text, namedNotes).trim().slice(0, excerptLength);
  if (excerpt === "") return null;

  return (
    <div inert className="line-clamp-2 text-muted">
      <Markdown text={excerpt} isUnfinished />
    </div>
  );
}
