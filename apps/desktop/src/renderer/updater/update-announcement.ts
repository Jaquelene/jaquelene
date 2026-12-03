import { toasts } from "@jaquelene/ui/toast";
import { useNavigate } from "@tanstack/react-router";
import { Schema } from "effect";
import { useEffect } from "react";
import { createPreference } from "#renderer/preferences/preference.ts";
import { useStore } from "#renderer/store.ts";
import { formatVersion } from "#renderer/updater/describe-status.ts";
import { getReleaseNotes } from "#renderer/updater/release-notes.ts";
import { updater } from "#renderer/updater/updater.ts";

const currentVersion = createPreference("updater.currentVersion", Schema.String, "");
export const previousVersion = createPreference("updater.previousVersion", Schema.String, "");

export function UpdateAnnouncement() {
  const navigate = useNavigate();
  const state = useStore(updater);
  const installed = state?.status._tag === "Disabled" ? undefined : state?.installedVersion;

  useEffect(() => {
    const previous = currentVersion.get();
    if (!installed || installed === previous) return;
    previousVersion.set(previous);
    currentVersion.set(installed);
    if (!previous) return;

    void getReleaseNotes(previous, installed).then((notes) => {
      if (!notes) return;
      const toast = toasts.add({
        title: `Updated to ${formatVersion(installed)}`,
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

  return null;
}
