import { Autocomplete } from "@base-ui/react/autocomplete";
import { cn } from "cn";
import type { ReactNode } from "react";
import { dialogRow, dialogRows } from "#ui/dialog-row.ts";
import { ScrollArea } from "#ui/scroll-area/scroll-area.tsx";

export interface Command {
  id: string;
  label: string;
  detail?: string;
  icon: ReactNode;
  run: () => void;
}

export interface CommandGroup {
  label?: string;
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
        className="h-14 w-full bg-transparent px-5 text-base outline-none placeholder:text-muted"
      />
      <Autocomplete.Empty className="px-5 pb-4 text-muted empty:hidden">
        {emptyMessage}
      </Autocomplete.Empty>
      <ScrollArea tabIndex={-1} className="max-h-[min(28rem,56dvh)]">
        <Autocomplete.List className={cn(dialogRows, "empty:hidden")}>
          {(group: CommandGroup, index: number) => (
            <Autocomplete.Group key={index} items={group.items} className="flex flex-col gap-0.5">
              {group.label && (
                <Autocomplete.GroupLabel className="flex h-8 items-center px-3 text-muted">
                  {group.label}
                </Autocomplete.GroupLabel>
              )}
              <Autocomplete.Collection>
                {(command: Command) => (
                  <Autocomplete.Item
                    key={command.id}
                    value={command}
                    className={cn(dialogRow, "list-option scroll-my-2 outline-none")}
                    onClick={() => onChoose(command)}
                  >
                    {command.icon}
                    <span className="truncate">{command.label}</span>
                    {command.detail && (
                      <span className="ml-auto max-w-2/5 shrink-0 truncate pl-3 text-muted">
                        {command.detail}
                      </span>
                    )}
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
