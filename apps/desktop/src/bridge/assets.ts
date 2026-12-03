import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const assetScheme = "asset";
export const maxAssetBytes = 20 * 1024 * 1024;

const assetLinkPrefix = "asset:";

export function assetUrl(assetId: string, pixels: number) {
  return `${assetScheme}://${assetId}?size=${Math.ceil(pixels)}`;
}

export function getAssetLink(assetId: string) {
  return assetLinkPrefix + assetId;
}

export function findAssetId(url: string) {
  return url.startsWith(assetLinkPrefix) ? url.slice(assetLinkPrefix.length) : undefined;
}

export const NamedAsset = Schema.Struct({ id: Schema.String, name: Schema.String });
export type NamedAsset = typeof NamedAsset.Type;

export const Asset = Schema.Struct({
  ...NamedAsset.fields,
  width: Schema.Number,
  height: Schema.Number,
});
export type Asset = typeof Asset.Type;

export const ImportedAssets = Schema.Struct({
  added: Schema.Array(NamedAsset),
  rejected: Schema.Array(Schema.String),
});
export type ImportedAssets = typeof ImportedAssets.Type;

export class UnsupportedAsset extends Schema.TaggedError<UnsupportedAsset>()(
  "UnsupportedAsset",
  {},
) {}

export class AssetRpcs extends RpcGroup.make(
  Rpc.make("WatchAssets", { success: Schema.Array(Asset), stream: true }),
  Rpc.make("AddAsset", {
    payload: { bytes: Schema.Uint8Array, name: Schema.String },
    success: Schema.String,
    error: UnsupportedAsset,
  }),
  Rpc.make("ImportAssets", { success: ImportedAssets }),
) {}
