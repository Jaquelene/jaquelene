import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rename, rm, stat, utimes, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp, { type Metadata } from "sharp";

const mimes = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
} as const;

type Format = keyof typeof mimes;
export type ImageMime = (typeof mimes)[Format];

export interface Image {
  data: Buffer;
  mime: ImageMime;
  width: number;
  height: number;
}

const maxEdge = 4096;
const renditionSizes = [64, 256, 512, 1024, 2048] as const;
const largestRendition = renditionSizes[renditionSizes.length - 1];
export const renditionMime = "image/webp";

function isFormat(format: string | undefined): format is Format {
  return format !== undefined && format in mimes;
}

function fitInside(edge: number) {
  return { width: edge, height: edge, fit: "inside", withoutEnlargement: true } as const;
}

function frameSize(metadata: Metadata) {
  const { width, height } = metadata.autoOrient;
  const isAnimated = (metadata.pages ?? 1) > 1;
  return { width, height: isAnimated ? (metadata.pageHeight ?? height) : height };
}

export async function normalizeImage(bytes: Uint8Array): Promise<Image | null> {
  const input = sharp(bytes, { animated: true });
  const metadata = await input.metadata().catch(() => null);
  if (!metadata || !isFormat(metadata.format)) return null;
  const mime = mimes[metadata.format];
  const size = frameSize(metadata);
  const isClean =
    !metadata.exif &&
    !metadata.xmp &&
    !metadata.iptc &&
    (metadata.orientation ?? 1) === 1 &&
    Math.max(size.width, size.height) <= maxEdge;
  if (isClean) return { data: Buffer.from(bytes), mime, ...size };

  const { data, info } = await input
    .autoOrient()
    .resize(fitInside(maxEdge))
    .toFormat(metadata.format)
    .toBuffer({ resolveWithObject: true });
  return { data, mime, width: info.width, height: info.pageHeight ?? info.height };
}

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

export function dataUrl(mime: string, data: Uint8Array) {
  return `data:${mime};base64,${Buffer.from(data).toString("base64")}`;
}

export function encodePng(bytes: Uint8Array) {
  return sharp(bytes).png().toBuffer();
}

function fitRenditionSize(pixels: number) {
  return renditionSizes.find((size) => size >= pixels) ?? largestRendition;
}

interface RenditionCacheOptions {
  directory: string;
  limitBytes: number;
}

export function createRenditionCache({ directory, limitBytes }: RenditionCacheOptions) {
  const pending = new Map<string, Promise<Buffer | null>>();

  function fileOf(sourceId: string, size: number) {
    const name = createHash("sha256").update(`${sourceId}\0${size}`).digest("hex");
    return path.join(directory, name);
  }

  async function readCached(file: string) {
    const data = await readFile(file).catch(() => null);
    if (data) {
      const now = new Date();
      void utimes(file, now, now).catch(() => undefined);
    }
    return data;
  }

  async function store(file: string, data: Buffer) {
    const temporaryFile = `${file}.tmp`;
    await mkdir(directory, { recursive: true });
    await writeFile(temporaryFile, data);
    await rename(temporaryFile, file);
  }

  async function produce(file: string, size: number, readSource: () => Promise<Buffer | null>) {
    const cached = await readCached(file);
    if (cached) return cached;
    const source = await readSource();
    if (!source) return null;
    const data = await sharp(source, { animated: true }).resize(fitInside(size)).webp().toBuffer();
    await store(file, data).catch(() => undefined);
    return data;
  }

  return {
    resolve: (sourceId: string, pixels: number, readSource: () => Promise<Buffer | null>) => {
      const size = fitRenditionSize(pixels);
      const file = fileOf(sourceId, size);
      const inflight = pending.get(file);
      if (inflight) return inflight;
      const task = produce(file, size, readSource).finally(() => pending.delete(file));
      pending.set(file, task);
      return task;
    },
    forget: async (sourceId: string) => {
      const files = renditionSizes.map((size) => fileOf(sourceId, size));
      await Promise.allSettled(files.map((file) => rm(file, { force: true })));
    },
    prune: async () => {
      const names = await readdir(directory).catch(() => []);
      const files = await Promise.all(
        names.map(async (name) => {
          const file = path.join(directory, name);
          const stats = await stat(file).catch(() => null);
          return stats ? [{ file, bytes: stats.size, modifiedAt: stats.mtimeMs }] : [];
        }),
      );
      let total = 0;
      const evicted = files
        .flat()
        .sort((a, b) => b.modifiedAt - a.modifiedAt)
        .filter(({ bytes }) => (total += bytes) > limitBytes);
      await Promise.allSettled(evicted.map(({ file }) => rm(file, { force: true })));
    },
  };
}
