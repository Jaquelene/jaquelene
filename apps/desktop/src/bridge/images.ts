import { defineSetting } from "@jaquelene/settings";
import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { ChatKind } from "#bridge/chats.ts";
import { NamedFile } from "#bridge/files.ts";
import { ModelChoice } from "#bridge/providers.ts";
import { search } from "#bridge/search.ts";

export const imageScheme = "image";
export const maxImageBytes = 20 * 1024 * 1024;
export const renditionSizes = [64, 256, 512, 1024, 2048] as const;

export const imageModel = defineSetting({
  key: "images.model",
  schema: Schema.NullOr(ModelChoice),
  default: null,
});

export function fitRenditionSize(pixels: number) {
  return renditionSizes.find((size) => size >= pixels) ?? renditionSizes[renditionSizes.length - 1];
}

export const imageSources = ["generated", "imported"] as const;
export const ImageSource = Schema.Literals(imageSources);
export type ImageSource = typeof ImageSource.Type;

export const ImageFile = Schema.Struct({
  ...NamedFile.fields,
  source: ImageSource,
  mime: Schema.String,
  width: Schema.Number,
  height: Schema.Number,
  createdAt: Schema.Number,
});
export type ImageFile = typeof ImageFile.Type;

export const ImportedImages = Schema.Struct({
  added: Schema.Array(NamedFile),
  rejected: Schema.Array(Schema.String),
});
export type ImportedImages = typeof ImportedImages.Type;

export const Provenance = Schema.Struct({
  prompt: Schema.NullOr(Schema.String),
  provider: Schema.NullOr(Schema.String),
  model: Schema.NullOr(Schema.String),
  referenceIds: Schema.Array(Schema.String),
  chat: Schema.NullOr(Schema.Struct({ id: Schema.String, kind: ChatKind, title: Schema.String })),
});
export type Provenance = typeof Provenance.Type;

export function getImageName({ name }: Pick<NamedFile, "name">) {
  return name.trim() || "Untitled image";
}

export function searchImages<Image extends NamedFile>(images: readonly Image[], query: string) {
  if (!query) return images;
  const labeled = images.map((image) => ({ label: image.name, image }));
  return search(labeled, query, Infinity).map(({ image }) => image);
}

export class UnsupportedImage extends Schema.TaggedError<UnsupportedImage>()(
  "UnsupportedImage",
  {},
) {}

export class ImageNotFound extends Schema.TaggedError<ImageNotFound>()("ImageNotFound", {}) {}

export class ImageRpcs extends RpcGroup.make(
  Rpc.make("WatchImages", { success: Schema.Array(ImageFile), stream: true }),
  Rpc.make("AddImage", {
    payload: { bytes: Schema.Uint8Array, name: Schema.String },
    success: Schema.String,
    error: UnsupportedImage,
  }),
  Rpc.make("ImportImages", { success: ImportedImages }),
  Rpc.make("ExportImage", { payload: NamedFile.fields, error: ImageNotFound }),
  Rpc.make("CopyImage", { payload: { id: Schema.String }, error: ImageNotFound }),
  Rpc.make("GetImageProvenance", {
    payload: { id: Schema.String },
    success: Schema.NullOr(Provenance),
  }),
) {}
