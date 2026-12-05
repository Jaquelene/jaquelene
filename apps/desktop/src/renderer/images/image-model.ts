import { imageModel } from "#bridge/images.ts";
import { settingStore } from "#renderer/settings/setting-store.ts";

export const imageModelStore = settingStore(imageModel);
