import {
  type HistoryState,
  linkOptions,
  type ParsedLocation,
  rootRouteId,
  useNavigate,
  useRouter,
  useSearch,
} from "@tanstack/react-router";
import { useEffect, useRef } from "react";

declare module "@tanstack/react-router" {
  interface HistoryState {
    pageIndex?: number;
  }
}

const fileParam = "file";

interface ViewerSearch {
  readonly file?: string;
}

export function validateViewerSearch({ file }: Record<string, unknown>): ViewerSearch {
  return typeof file === "string" ? { file } : {};
}

function overPage({ pageIndex, __TSR_index }: ParsedLocation["state"]): HistoryState {
  return { pageIndex: pageIndex ?? __TSR_index };
}

export function fileLink(fileId: string) {
  return linkOptions({
    to: ".",
    search: (search) => ({ ...search, [fileParam]: fileId }),
    state: overPage,
    resetScroll: false,
  });
}

export function pageHref(href: string) {
  const [path = "", query] = href.split("?", 2);
  const search = new URLSearchParams(query);
  if (!search.has(fileParam)) return href;
  search.delete(fileParam);
  return search.size > 0 ? `${path}?${search}` : path;
}

export function useViewedFileId() {
  return useSearch({ from: rootRouteId, select: ({ file }) => file });
}

export function useOpenFile() {
  const navigate = useNavigate();
  return (fileId: string) => void navigate(fileLink(fileId));
}

export function useShowFile() {
  const navigate = useNavigate();
  return (fileId: string) => void navigate({ ...fileLink(fileId), replace: true });
}

export function useCloseFile() {
  const { history } = useRouter();
  const isClosing = useRef(false);

  useEffect(
    () =>
      history.subscribe(() => {
        isClosing.current = false;
      }),
    [history],
  );

  return () => {
    const { href, state } = history.location;
    const page = pageHref(href);
    if (isClosing.current || page === href) return;
    const { pageIndex, __TSR_index: index } = state;
    if (pageIndex === undefined || pageIndex >= index) return history.replace(page);
    isClosing.current = true;
    history.go(pageIndex - index);
  };
}
