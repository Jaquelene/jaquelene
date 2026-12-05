import { useParams } from "@tanstack/react-router";
import { assets } from "#renderer/assets/assets.ts";
import { useStoreSelection } from "#renderer/store.ts";

export function useOpenFileId() {
  return useParams({ strict: false, select: ({ fileId }) => fileId });
}

export function useOpenFile() {
  const openId = useOpenFileId();
  return useStoreSelection(assets, (list) => list?.find(({ id }) => id === openId));
}
