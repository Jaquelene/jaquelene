import { useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { matchHref } from "#renderer/app-shell/match-href.ts";

type RenderName = (name: string | undefined) => ReactNode;

export interface PageNameProps {
  params: Record<string, string>;
  children: RenderName;
}

export function PageName({ href, children }: { href: string; children: RenderName }) {
  const router = useRouter();
  const [routes, params] = matchHref(router, href);
  const page = routes.findLast((route) => route.options.staticData?.title)?.options.staticData;
  if (page?.name) return <page.name params={params}>{children}</page.name>;
  return children(typeof page?.title === "string" ? page.title : undefined);
}
