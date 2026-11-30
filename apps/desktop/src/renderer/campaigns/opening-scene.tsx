import { Reply } from "#renderer/chats/reply.tsx";
import { useNoteText } from "#renderer/notes/use-note-text.ts";

export function OpeningScene({ noteId }: { noteId: string }) {
  const text = useNoteText(noteId);
  if (text === "") return null;

  return (
    <div data-entrance="opening">
      <Reply
        message={{
          id: noteId,
          versionIds: [],
          role: "assistant",
          status: "complete",
          thinking: "",
          text,
          error: null,
        }}
      />
    </div>
  );
}
