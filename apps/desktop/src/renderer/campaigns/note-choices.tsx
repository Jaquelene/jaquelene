import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import Search01Icon from "@hugeicons-pro/core-stroke-rounded/Search01Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Markdown } from "@jaquelene/markdown";
import { Button } from "@jaquelene/ui/button";
import { Item } from "@jaquelene/ui/item";
import { RadioGroup } from "@jaquelene/ui/radio-group";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { getNoteName, type NoteSummary } from "#bridge/notes.ts";
import { createNote } from "#renderer/notes/notes.ts";
import { search } from "#renderer/search.ts";

interface Props {
  question: string;
  description: string;
  notes: readonly NoteSummary[];
  usedIds: ReadonlySet<string | null>;
  excerpts: ReadonlyMap<string, string>;
  selectedId: string | null;
  onSelect: (noteId: string) => void;
}

export function NoteChoices({
  question,
  description,
  notes,
  usedIds,
  excerpts,
  selectedId,
  onSelect,
}: Props) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const name = query.trim();
  const choices = notes.map((note) => ({ id: note.id, label: getNoteName(note) }));

  async function create() {
    const { id: noteId, saved } = createNote(name);
    if (!(await saved)) return;
    onSelect(noteId);
    await navigate({ to: "/library/notes/$noteId", params: { noteId } });
  }

  function findChoices(isUsed: boolean) {
    const candidates = choices.filter(({ id }) => usedIds.has(id) === isUsed);
    return search(candidates, name);
  }

  const groups = [
    { label: "Used before", choices: findChoices(true) },
    { label: "Notes", choices: findChoices(false) },
  ].filter((group) => group.choices.length > 0);

  return (
    <>
      <Item.Group>
        <Item.Root>
          <Item.Content>
            <div>{question}</div>
            <Item.Description>{description}</Item.Description>
          </Item.Content>
          <Item.Control>
            <Button onClick={() => void create()}>
              <HugeiconsIcon icon={Add01Icon} />
              New note
            </Button>
          </Item.Control>
        </Item.Root>
        {notes.length > 0 && (
          <label className="flex items-center gap-2">
            <HugeiconsIcon icon={Search01Icon} className="size-4 shrink-0 text-muted" />
            <input
              type="search"
              aria-label="Search notes"
              placeholder="Search notes…"
              className="h-11 min-w-0 flex-1 appearance-none bg-transparent outline-none placeholder:text-muted"
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
            />
          </label>
        )}
      </Item.Group>
      {notes.length > 0 && groups.length === 0 && (
        <Item.Group>
          <Item.Root className="text-muted">No results</Item.Root>
        </Item.Group>
      )}
      <RadioGroup.Root
        aria-label={question}
        value={selectedId}
        onValueChange={(noteId) => noteId !== null && onSelect(noteId)}
        render={<Item.Sections />}
        className="empty:hidden"
      >
        {groups.map((group) => (
          <Item.Section key={group.label}>
            <Item.SectionTitle>{group.label}</Item.SectionTitle>
            <Item.Group>
              {group.choices.map(({ id, label }) => (
                <Item.Choice key={id}>
                  <Item.Content className="flex-1">
                    <span className="truncate">{label}</span>
                    <NoteExcerpt text={excerpts.get(id)} />
                  </Item.Content>
                  <RadioGroup.Option value={id}>
                    <HugeiconsIcon icon={Tick02Icon} />
                  </RadioGroup.Option>
                </Item.Choice>
              ))}
            </Item.Group>
          </Item.Section>
        ))}
      </RadioGroup.Root>
    </>
  );
}

function NoteExcerpt({ text }: { text: string | undefined }) {
  if (!text) return null;

  return (
    <div inert className="line-clamp-1 text-muted **:[font-size:inherit] **:[font-weight:inherit]">
      <Markdown text={text} isUnfinished />
    </div>
  );
}
