import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const assetScheme = "asset";

export function assetUrl(assetId: string) {
  return `${assetScheme}://${assetId}`;
}

export class UnsupportedAsset extends Schema.TaggedError<UnsupportedAsset>()(
  "UnsupportedAsset",
  {},
) {}

export class AssetRpcs extends RpcGroup.make(
  Rpc.make("AddAsset", {
    payload: { bytes: Schema.Uint8Array },
    success: Schema.String,
    error: UnsupportedAsset,
  }),
) {}
