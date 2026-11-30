import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { useEffect, useState } from "react";
import { type Note, replaceNoteLinks } from "#bridge/notes.ts";
import { Reply } from "#renderer/chats/reply.tsx";
import { loadNote, notes } from "#renderer/notes/notes.ts";
import { useStore } from "#renderer/store.ts";

export function OpeningScene({ noteId }: { noteId: string }) {
  const namedNotes = useStore(notes) ?? [];
  const [note, setNote] = useState<Note>();

  useEffect(() => {
    const controller = new AbortController();
    loadNote(noteId, controller.signal).then(
      (openNote) => setNote(openNote?.get()),
      () => undefined,
    );
    return () => controller.abort();
  }, [noteId]);

  if (!note) return null;

  return (
    <div className="chat-column select-text">
      <div data-entrance="opening" className="mx-chat-gutter">
        <ScrollArea className="max-h-56 [--scroll-fade:7rem]">
          <Reply
            key={note.id}
            message={{
              id: note.id,
              versionIds: [],
              role: "assistant",
              status: "complete",
              thinking: "",
              text: replaceNoteLinks(note.text, namedNotes).trim(),
              error: null,
            }}
          />
        </ScrollArea>
      </div>
    </div>
  );
}
