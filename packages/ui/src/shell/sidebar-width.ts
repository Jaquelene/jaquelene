export const minSidebarWidth = 200;
export const maxSidebarWidth = 360;
export const defaultSidebarWidth = 244;
export const sidebarWidthProperty = "--shell-sidebar-width";

export function clampSidebarWidth(width: number) {
  return Math.round(Math.min(maxSidebarWidth, Math.max(minSidebarWidth, width)));
}
