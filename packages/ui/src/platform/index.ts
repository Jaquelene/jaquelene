type Platform = "mac" | "windows" | "linux";

const { platform: declared } = document.documentElement.dataset;

export const platform: Platform = declared === "mac" || declared === "windows" ? declared : "linux";

export function byPlatform<T>(choices: Record<Platform, T>) {
  return choices[platform];
}
