import { Menu } from "@base-ui/react/menu";
import { cn } from "cn";
import { createContext, type ReactNode, use, useRef, useState } from "react";
import type { WithClassName } from "#ui/class-name.ts";
import { menuSurface, popupNote } from "#ui/popup.ts";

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

export type PopupProps = Omit<WithClassName<Menu.Popup.Props>, "children"> & {
  children: ReactNode | ((query: string) => ReactNode);
};

export function Popup({ className, children, ...props }: PopupProps) {
  const { search, query } = use(FilterContext);
  const list = useRef<HTMLDivElement>(null);
  const [lockedWidth, setLockedWidth] = useState<number>();
  const placeholder = search?.placeholder ?? "Filter…";

  return (
    <Menu.Popup
      {...props}
      className={cn(menuSurface, "flex max-h-(--available-height) flex-col", className)}
    >
      <Menu.Input
        aria-label={placeholder}
        placeholder={placeholder}
        className={
          search || lockedWidth
            ? "h-9 min-w-0 shrink-0 border-b border-line bg-transparent px-3.5 outline-none placeholder:text-subtle"
            : "sr-only"
        }
        onChange={() => setLockedWidth((width) => width ?? list.current?.offsetWidth)}
      />
      {!search && query && <Menu.Empty className={cn(popupNote, "m-1")}>No matches</Menu.Empty>}
      <Menu.List
        ref={list}
        style={{ minWidth: lockedWidth }}
        data-filtering={query ? "" : undefined}
        className="group/list min-h-0 overflow-y-auto p-1"
      >
        {typeof children === "function" ? children(query) : children}
      </Menu.List>
    </Menu.Popup>
  );
}
