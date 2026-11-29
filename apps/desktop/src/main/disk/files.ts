import { promises as fs } from "original-fs";
import path from "node:path";
import { nullIfMissing } from "#main/storage/storage-error.ts";

const statBlockBytes = 512;

export async function listFiles(directory: string) {
  const names = (await nullIfMissing(fs.readdir(directory))) ?? [];
  return names.map((name) => path.join(directory, name));
}

export async function findFiles(directories: string[], pattern: RegExp) {
  const files = await Promise.all(directories.map(listFiles));
  return files.flat().filter((file) => pattern.test(path.basename(file)));
}

export async function measure(file: string): Promise<number> {
  const stats = await nullIfMissing(fs.lstat(file));
  if (!stats) return 0;
  const children = stats.isDirectory() ? await listFiles(file) : [];
  const sizes = await Promise.all(children.map(measure));
  return sizes.reduce((total, size) => total + size, stats.blocks * statBlockBytes);
}
