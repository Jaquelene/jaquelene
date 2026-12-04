import { escapeShortcut } from "@jaquelene/ui/keyboard";
import { useRouter } from "@tanstack/react-router";
import { getReturnHref, sectionPages } from "#renderer/app-shell/section-pages.ts";
import { useShortcut } from "#renderer/use-shortcut.ts";

export function useReturnShortcut() {
  const router = useRouter();

  useShortcut(escapeShortcut, () => {
    void router.navigate({ href: getReturnHref(sectionPages.get()) });
  });
}
