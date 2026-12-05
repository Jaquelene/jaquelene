import { Effect, Layer, Stream } from "effect";
import { BrowserWindow, ipcMain, type IpcMainEvent, nativeTheme } from "electron";
import { themeChannel } from "#bridge/channel.ts";
import { appTheme, systemThemes, themes, type ThemeSetting } from "#bridge/theme.ts";
import { listen } from "#main/listen.ts";
import { Settings } from "#main/settings/settings.ts";

let setting: ThemeSetting = "system";

export function getBackgroundColor() {
  const scheme = nativeTheme.shouldUseDarkColors ? "dark" : "light";
  return themes[setting === "system" ? systemThemes[scheme] : setting].background;
}

function updateWindowBackgrounds() {
  for (const window of BrowserWindow.getAllWindows()) {
    window.setBackgroundColor(getBackgroundColor());
  }
}

function applySetting(newSetting: ThemeSetting) {
  setting = newSetting;
  nativeTheme.themeSource = setting === "system" ? "system" : themes[setting].scheme;
  updateWindowBackgrounds();
}

export const layerTheme = Layer.effectDiscard(
  Effect.gen(function* () {
    const settings = yield* Settings;
    applySetting((yield* settings.read)(appTheme));
    yield* Effect.forkScoped(
      Stream.runForEach(settings.watch(appTheme), (newSetting) =>
        Effect.sync(() => applySetting(newSetting)),
      ),
    );
    yield* listen(nativeTheme, "updated", updateWindowBackgrounds);
    yield* listen(ipcMain, themeChannel, (event: IpcMainEvent) => {
      event.returnValue = setting;
    });
  }),
);
