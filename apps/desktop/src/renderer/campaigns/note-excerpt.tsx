import { Markdown } from "@jaquelene/markdown";
import { useNoteText } from "#renderer/notes/use-note-text.ts";

const excerptLength = 200;

export function NoteExcerpt({ noteId }: { noteId: string }) {
  const text = useNoteText(noteId);
  if (text === "") return null;

  return (
    <div inert className="line-clamp-2 text-muted">
      <Markdown text={text.slice(0, excerptLength)} isUnfinished />
    </div>
  );
}
