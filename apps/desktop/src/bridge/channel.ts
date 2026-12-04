export const connectChannel = "connect";
export const readyChannel = "ready";
export const settingsChannel = "settings";
export const platformChannel = "platform";
export const themeChannel = "theme";
export const zoomChannel = "zoom";
export const zoomStepChannel = "zoom-step";
export const commandPaletteChannel = "command-palette";

export const menuChannels = [settingsChannel, zoomStepChannel, commandPaletteChannel] as const;
export type MenuChannel = (typeof menuChannels)[number];
