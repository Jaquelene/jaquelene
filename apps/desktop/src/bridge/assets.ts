import { defineSetting } from "@jaquelene/settings";
import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { ModelChoice } from "#bridge/providers.ts";
import { search } from "#bridge/search.ts";

export const assetScheme = "asset";
export const maxAssetBytes = 20 * 1024 * 1024;
export const renditionSizes = [64, 256, 512, 1024, 2048] as const;

export const imageModel = defineSetting({
  key: "images.model",
  schema: Schema.NullOr(ModelChoice),
  default: null,
});

export function fitRenditionSize(pixels: number) {
  return renditionSizes.find((size) => size >= pixels) ?? renditionSizes[renditionSizes.length - 1];
}

const assetLinkPrefix = `${assetScheme}:`;
const assetIdSource = "[0-9a-f]{64}";
const assetIdPattern = new RegExp(`^${assetIdSource}$`);
const embedPattern = new RegExp(String.raw`\]\(${assetLinkPrefix}(${assetIdSource})\)`, "g");

export function isAssetId(id: string) {
  return assetIdPattern.test(id);
}

export function getAssetLink(assetId: string) {
  return assetLinkPrefix + assetId;
}

export function findAssetId(url: string) {
  return url.startsWith(assetLinkPrefix) ? url.slice(assetLinkPrefix.length) : undefined;
}

export function findEmbeddedAssetIds(text: string) {
  return Array.from(text.matchAll(embedPattern), ([, id]) => id);
}

export const NamedAsset = Schema.Struct({ id: Schema.String, name: Schema.String });
export type NamedAsset = typeof NamedAsset.Type;

export const Asset = Schema.Struct({
  ...NamedAsset.fields,
  mime: Schema.String,
  width: Schema.Number,
  height: Schema.Number,
  createdAt: Schema.Number,
});
export type Asset = typeof Asset.Type;

export const ImportedAssets = Schema.Struct({
  added: Schema.Array(NamedAsset),
  rejected: Schema.Array(Schema.String),
});
export type ImportedAssets = typeof ImportedAssets.Type;

export const AssetUsage = Schema.Struct({
  artwork: Schema.Array(Schema.String),
  documents: Schema.Array(Schema.String),
  chats: Schema.Array(Schema.String),
  campaignIds: Schema.Array(Schema.String),
});
export type AssetUsage = typeof AssetUsage.Type;
export type AssetPlace = Exclude<keyof AssetUsage, "campaignIds">;

export type UsageByAsset = Readonly<Record<string, AssetUsage>>;

const noUsage: AssetUsage = { artwork: [], documents: [], chats: [], campaignIds: [] };

export function usageOf(usage: UsageByAsset, assetId: string) {
  return usage[assetId] ?? noUsage;
}

export function getImageName({ name }: Pick<NamedAsset, "name">) {
  return name.trim() || "Untitled image";
}

export function searchImages<Image extends NamedAsset>(images: readonly Image[], query: string) {
  if (!query) return images;
  const labeled = images.map((image) => ({ label: image.name, image }));
  return search(labeled, query, Infinity).map(({ image }) => image);
}

export class UnsupportedAsset extends Schema.TaggedError<UnsupportedAsset>()(
  "UnsupportedAsset",
  {},
) {}

export class AssetNotFound extends Schema.TaggedError<AssetNotFound>()("AssetNotFound", {}) {}

export const ImageJob = Schema.Struct({ id: Schema.String, name: Schema.String });
export type ImageJob = typeof ImageJob.Type;

export const ImageRequest = Schema.Struct({
  choice: ModelChoice,
  prompt: Schema.String,
  references: Schema.Array(Schema.String),
});
export type ImageRequest = typeof ImageRequest.Type;

export const ImageFailureReason = Schema.Literals([
  "CannotMakeImages",
  "MissingImage",
  "UnsupportedAsset",
  "Setup",
  "UsageLimit",
  "RateLimited",
  "Blocked",
  "Unavailable",
  "Failed",
]);
export type ImageFailureReason = typeof ImageFailureReason.Type;

export class ImageNotMade extends Schema.TaggedError<ImageNotMade>()("ImageNotMade", {
  name: Schema.String,
  reason: ImageFailureReason,
}) {}

export class AssetRpcs extends RpcGroup.make(
  Rpc.make("WatchAssets", { success: Schema.Array(Asset), stream: true }),
  Rpc.make("AddAsset", {
    payload: { bytes: Schema.Uint8Array, name: Schema.String },
    success: Schema.String,
    error: UnsupportedAsset,
  }),
  Rpc.make("ImportAssets", { success: ImportedAssets }),
  Rpc.make("SaveAsset", { payload: NamedAsset.fields, error: AssetNotFound }),
  Rpc.make("CopyAsset", { payload: { id: Schema.String }, error: AssetNotFound }),
  Rpc.make("GetAssetUsage", { success: Schema.Record(Schema.String, AssetUsage) }),
  Rpc.make("RenameAsset", { payload: NamedAsset.fields }),
  Rpc.make("DeleteAssets", { payload: { assetIds: Schema.Array(Schema.String) } }),
  Rpc.make("WatchImageJobs", { success: Schema.Array(ImageJob), stream: true }),
  Rpc.make("GenerateImage", { payload: ImageRequest, success: NamedAsset, error: ImageNotMade }),
) {}
