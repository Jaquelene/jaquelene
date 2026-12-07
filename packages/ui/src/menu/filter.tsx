import { Menu } from "@base-ui/react/menu";
import { createContext, type ReactNode, use, useRef, useState } from "react";
import { popupNote } from "#ui/popup.ts";

export interface Search {
  placeholder: string;
}

const FilterContext = createContext<{ search?: Search; query: string }>({ query: "" });

type OnOpenChange<Details> = (open: boolean, details: Details) => void;

interface FilterProps<Details> {
  search?: Search;
  onOpenChange?: OnOpenChange<Details>;
  children: (onOpenChange: OnOpenChange<Details>) => ReactNode;
}

export function Filter<Details>({ search, onOpenChange, children }: FilterProps<Details>) {
  const [query, setQuery] = useState("");

  return (
    <Menu.FilterProvider
      value={query}
      filter={search ? null : undefined}
      autoHighlight
      onValueChange={(value, { reason }) => {
        if (reason !== "popup-close") setQuery(value);
      }}
    >
      <FilterContext value={{ search, query }}>
        {children((open, details) => {
          if (open) setQuery("");
          onOpenChange?.(open, details);
        })}
      </FilterContext>
    </Menu.FilterProvider>
  );
}

export type BodyChildren = ReactNode | ((query: string) => ReactNode);

const inputLook =
  "-mx-1 -mt-1 mb-1 block h-9 w-[calc(100%+0.5rem)] min-w-0 border-b border-line bg-transparent px-3.5 outline-none placeholder:text-subtle";

export function Body({ children }: { children: BodyChildren }) {
  const { search, query } = use(FilterContext);
  const list = useRef<HTMLDivElement>(null);
  const [lockedWidth, setLockedWidth] = useState<number>();
  const placeholder = search?.placeholder ?? "Filter…";

  return (
    <>
      <Menu.Input
        aria-label={placeholder}
        placeholder={placeholder}
        className={search || lockedWidth ? inputLook : "sr-only"}
        onChange={() => setLockedWidth((width) => width ?? list.current?.offsetWidth)}
      />
      {!search && query && <Menu.Empty className={popupNote}>No matches</Menu.Empty>}
      <Menu.List
        ref={list}
        style={{ minWidth: lockedWidth }}
        data-filtering={query ? "" : undefined}
        className="group/list"
      >
        {typeof children === "function" ? children(query) : children}
      </Menu.List>
    </>
  );
}
