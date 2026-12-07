import { createContext, type ReactNode, use } from "react";
import type { MarkdownLink } from "./syntax.ts";

export type RenderLink = (link: MarkdownLink) => ReactNode;

export const RenderLinkContext = createContext<RenderLink | undefined>(undefined);

export const RenderImageContext = createContext<RenderLink | undefined>(undefined);

interface Props {
  link: MarkdownLink;
  isImage: boolean;
  children: ReactNode;
}

export function CustomLink({ link, isImage, children }: Props) {
  return use(isImage ? RenderImageContext : RenderLinkContext)?.(link) || children;
}
