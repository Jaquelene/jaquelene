import { Context, Effect, Layer, Schema, Semaphore } from "effect";
import { BrowserWindow, ipcMain, type IpcMainEvent, nativeTheme } from "electron";
import { themeChannel } from "#bridge/channel.ts";
import { systemThemes, themes, ThemeSetting } from "#bridge/theme.ts";
import { listen } from "#main/listen.ts";
import { logFailure } from "#main/log.ts";
import { readDataFile, writeDataFile } from "#main/storage/data-file.ts";

const themeFile = "theme.json";
const SavedSetting = Schema.fromJsonString(ThemeSetting);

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

const restoreSetting = Effect.gen(function* () {
  const file = yield* readDataFile(themeFile);
  if (file) applySetting(yield* Schema.decodeUnknownEffect(SavedSetting)(file.toString()));
}).pipe(Effect.catch((error) => logFailure("Couldn't restore the theme", error)));

export class Theme extends Context.Service<
  Theme,
  { readonly set: (setting: ThemeSetting) => Effect.Effect<void> }
>()("@jaquelene/desktop/Theme") {
  static readonly layer = Layer.effect(Theme)(
    Effect.gen(function* () {
      const lock = yield* Semaphore.make(1);

      yield* restoreSetting;
      yield* listen(nativeTheme, "updated", updateWindowBackgrounds);
      yield* listen(ipcMain, themeChannel, (event: IpcMainEvent) => {
        event.returnValue = setting;
      });

      return Theme.of({
        set: (newSetting) =>
          Effect.sync(() => applySetting(newSetting)).pipe(
            Effect.andThen(
              writeDataFile(themeFile, JSON.stringify(newSetting)).pipe(Semaphore.withPermit(lock)),
            ),
            Effect.catch(({ cause }) => logFailure("Couldn't save the theme", cause)),
            Effect.uninterruptible,
          ),
      });
    }),
  );
}
