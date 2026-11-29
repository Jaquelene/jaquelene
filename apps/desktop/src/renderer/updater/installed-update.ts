import { toasts } from "@jaquelene/ui/toast";
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useLiveValue } from "#renderer/backend/live-value.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { updater } from "#renderer/updater/updater.ts";
import { getReleaseNotes } from "#renderer/updater/use-release-notes.ts";

const lastVersion = createPreference<string>("updater.lastVersion", "");
export const previousVersion = createPreference<string>("updater.previousVersion", "");

export function useAnnounceUpdate() {
  const navigate = useNavigate();
  const state = useLiveValue(updater);
  const installed = state?.status._tag === "Disabled" ? undefined : state?.installedVersion;

  useEffect(() => {
    const previous = lastVersion.get();
    if (!installed || installed === previous) return;
    previousVersion.set(previous);
    lastVersion.set(installed);
    if (!previous) return;

    void getReleaseNotes(previous, installed).then((notes) => {
      if (!notes) return;
      const toast = toasts.add({
        title: `Updated to ${installed}`,
        actionProps: {
          children: "See what’s new",
          onClick: () => {
            toasts.close(toast);
            void navigate({ to: "/settings/updates" });
          },
        },
      });
    });
  }, [installed, navigate]);
}
