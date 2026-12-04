import type { ReactNode } from "react";

export interface ListItem {
  id: string;
  name: string;
  detail?: string;
}

export interface ItemView {
  content: ReactNode;
  className?: string;
}
