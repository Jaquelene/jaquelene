import { Menu } from "@base-ui/react/menu";
import { createContext, type ReactNode, use, useRef, useState } from "react";

export interface Search {
  placeholder: string;
}

interface FilterState {
  search?: Search;
  query: string;
  width?: number;
  lockWidth: (width: number) => void;
}

const FilterContext = createContext<FilterState>({ query: "", lockWidth: () => {} });

type OnOpenChange<Details> = (open: boolean, details: Details) => void;

interface FilterProps<Details> {
  search?: Search;
  onOpenChange?: OnOpenChange<Details>;
  children: (onOpenChange: OnOpenChange<Details>) => ReactNode;
}

export function Filter<Details>({ search, onOpenChange, children }: FilterProps<Details>) {
  const [query, setQuery] = useState("");
  const [width, setWidth] = useState<number>();

  return (
    <Menu.FilterProvider
      value={query}
      filter={search ? null : undefined}
      autoHighlight
      onValueChange={(value, { reason }) => {
        if (reason !== "popup-close") setQuery(value);
      }}
    >
      <FilterContext value={{ search, query, width, lockWidth: setWidth }}>
        {children((open, details) => {
          if (open) {
            setQuery("");
            setWidth(undefined);
          }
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
  const { search, query, width, lockWidth } = use(FilterContext);
  const list = useRef<HTMLDivElement>(null);
  const placeholder = search?.placeholder ?? "Filter…";
  const shown = search !== undefined || width !== undefined;

  return (
    <>
      <Menu.Input
        aria-label={placeholder}
        placeholder={placeholder}
        className={shown ? inputLook : "sr-only"}
        onChange={() => {
          if (width === undefined && list.current) lockWidth(list.current.offsetWidth);
        }}
      />
      {!search && query && (
        <Menu.Empty className="flex h-8 items-center px-2.5 text-muted">No matches</Menu.Empty>
      )}
      <Menu.List
        ref={list}
        style={{ minWidth: width }}
        data-filtering={query ? "" : undefined}
        className="group/list"
      >
        {typeof children === "function" ? children(query) : children}
      </Menu.List>
    </>
  );
}
