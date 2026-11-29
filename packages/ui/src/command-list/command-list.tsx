import { Autocomplete } from "@base-ui/react/autocomplete";
import type { ReactNode } from "react";
import { ScrollArea } from "#ui/scroll-area/scroll-area.tsx";

export interface Command {
  id: string;
  label: string;
  icon: ReactNode;
  run: () => void;
}

export interface CommandGroup {
  label: string;
  items: readonly Command[];
}

interface Props {
  placeholder: string;
  emptyMessage: string;
  query: string;
  onQueryChange: (query: string) => void;
  groups: readonly CommandGroup[];
  onChoose: (command: Command) => void;
}

export function CommandList({
  placeholder,
  emptyMessage,
  query,
  onQueryChange,
  groups,
  onChoose,
}: Props) {
  return (
    <Autocomplete.Root
      inline
      open
      items={groups}
      filter={null}
      autoHighlight="always"
      keepHighlight
      value={query}
      onValueChange={(value, { reason }) => {
        if (reason !== "item-press") onQueryChange(value);
      }}
      itemToStringValue={(command: Command) => command.label}
    >
      <Autocomplete.Input
        aria-label={placeholder}
        placeholder={placeholder}
        className="h-14 w-full bg-transparent px-5 outline-none placeholder:text-muted"
      />
      <Autocomplete.Empty className="px-5 pb-4 text-muted empty:hidden">
        {emptyMessage}
      </Autocomplete.Empty>
      <ScrollArea tabIndex={-1} className="max-h-[50dvh]">
        <Autocomplete.List className="grid gap-2 px-2 pb-2 empty:hidden">
          {(group: CommandGroup) => (
            <Autocomplete.Group key={group.label} items={group.items}>
              <Autocomplete.GroupLabel className="px-3 pb-1 text-muted">
                {group.label}
              </Autocomplete.GroupLabel>
              <Autocomplete.Collection>
                {(command: Command) => (
                  <Autocomplete.Item
                    key={command.id}
                    value={command}
                    className="list-option inner-rounded-2 flex h-9 items-center gap-2.5 px-3 outline-none [&_svg]:size-4 [&_svg]:shrink-0"
                    onClick={() => onChoose(command)}
                  >
                    {command.icon}
                    <span className="truncate">{command.label}</span>
                  </Autocomplete.Item>
                )}
              </Autocomplete.Collection>
            </Autocomplete.Group>
          )}
        </Autocomplete.List>
      </ScrollArea>
    </Autocomplete.Root>
  );
}
