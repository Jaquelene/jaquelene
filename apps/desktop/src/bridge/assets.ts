import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const assetScheme = "asset";

export function assetUrl(assetId: string, pixels?: number) {
  const url = `${assetScheme}://${assetId}`;
  return pixels === undefined ? url : `${url}?size=${Math.ceil(pixels)}`;
}

export const Asset = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  width: Schema.Number,
  height: Schema.Number,
});
export type Asset = typeof Asset.Type;

export const ImportedAssets = Schema.Struct({
  added: Schema.Array(Schema.String),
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
