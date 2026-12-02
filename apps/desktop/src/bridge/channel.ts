export const connectChannel = "connect";
export const readyChannel = "ready";
export const openSettingsChannel = "open-settings";
export const platformChannel = "platform";
export const themeChannel = "theme";
export const zoomChannel = "zoom";
export const zoomStepChannel = "zoom-step";

export const menuChannels = [openSettingsChannel, zoomStepChannel] as const;
export type MenuChannel = (typeof menuChannels)[number];
