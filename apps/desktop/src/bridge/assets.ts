import { defineSetting } from "@jaquelene/settings";
import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { ChatKind } from "#bridge/chats.ts";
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

export const assetSources = ["generated", "imported"] as const;
export const AssetSource = Schema.Literals(assetSources);
export type AssetSource = typeof AssetSource.Type;

export const Asset = Schema.Struct({
  ...NamedAsset.fields,
  source: AssetSource,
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

export const Provenance = Schema.Struct({
  prompt: Schema.NullOr(Schema.String),
  provider: Schema.NullOr(Schema.String),
  model: Schema.NullOr(Schema.String),
  referenceIds: Schema.Array(Schema.String),
  chat: Schema.NullOr(Schema.Struct({ id: Schema.String, kind: ChatKind, title: Schema.String })),
});
export type Provenance = typeof Provenance.Type;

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
  Rpc.make("GetProvenance", {
    payload: { assetId: Schema.String },
    success: Schema.NullOr(Provenance),
  }),
  Rpc.make("RenameAsset", { payload: NamedAsset.fields }),
  Rpc.make("DeleteAssets", { payload: { assetIds: Schema.Array(Schema.String) } }),
) {}
