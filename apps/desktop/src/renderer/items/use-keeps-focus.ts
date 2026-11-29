import { useLocation } from "@tanstack/react-router";

declare module "@tanstack/react-router" {
  interface HistoryState {
    keepsFocus?: boolean;
  }
}

export function useKeepsFocus() {
  return useLocation({ select: ({ state }) => state.keepsFocus ?? false });
}
