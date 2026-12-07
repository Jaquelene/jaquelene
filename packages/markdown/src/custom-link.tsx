import { createContext, type ReactNode, use } from "react";
import type { MarkdownLink } from "./syntax.ts";

export type RenderLink = (link: MarkdownLink) => ReactNode;

export const RenderLinkContext = createContext<RenderLink | undefined>(undefined);

export const RenderImageContext = createContext<RenderLink | undefined>(undefined);

interface Props {
  link: MarkdownLink;
  children: ReactNode;
}

export function CustomLink({ link, children }: Props) {
  return use(RenderLinkContext)?.(link) || children;
}

export function CustomImage({ link, children }: Props) {
  return use(RenderImageContext)?.(link) || children;
}
