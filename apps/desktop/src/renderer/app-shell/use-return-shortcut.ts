import { useRouter } from "@tanstack/react-router";
import { getReturnHref } from "#renderer/app-shell/section-pages.ts";
import { useEscape } from "#renderer/escape.ts";

export function useReturnShortcut() {
  const router = useRouter();

  useEscape(true, () => {
    void router.navigate({ href: getReturnHref() });
  });
}
