import { createStore } from "#renderer/store.ts";
import { type SettingsPageId, settingsPages } from "#renderer/settings/settings-pages.ts";

interface SettingsDialogState {
  isOpen: boolean;
  page: SettingsPageId;
}

export const settingsDialog = createStore<SettingsDialogState>({
  isOpen: false,
  page: "appearance",
});

export async function openSettings(page = settingsDialog.get().page) {
  const state = settingsDialog.get();
  await settingsPages[page].load?.();
  if (settingsDialog.get() !== state) return;
  settingsDialog.set({ isOpen: true, page });
}

export function closeSettings() {
  settingsDialog.set({ ...settingsDialog.get(), isOpen: false });
}
