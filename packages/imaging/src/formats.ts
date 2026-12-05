export const mimes = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
} as const;

export type ImageFormat = keyof typeof mimes;
export type ImageMime = (typeof mimes)[ImageFormat];

const fileExtensions: Record<ImageMime, readonly string[]> = {
  "image/png": ["png"],
  "image/jpeg": ["jpg", "jpeg"],
  "image/webp": ["webp"],
  "image/gif": ["gif"],
};

export const imageExtensions = Object.values(fileExtensions).flat();

export function extensionOf(mime: string) {
  return Object.hasOwn(fileExtensions, mime) ? fileExtensions[mime as ImageMime][0] : undefined;
}

export function imageStem(name: string) {
  const dot = name.lastIndexOf(".");
  const hasImageExtension = dot > 0 && imageExtensions.includes(name.slice(dot + 1).toLowerCase());
  return hasImageExtension ? name.slice(0, dot) : name;
}
