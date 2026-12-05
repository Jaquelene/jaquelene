import { useParams } from "@tanstack/react-router";
import { imageFiles } from "#renderer/images/images.ts";
import { useStoreSelection } from "#renderer/store.ts";

export function useOpenFileId() {
  return useParams({ strict: false, select: ({ fileId }) => fileId });
}

export function useOpenFile() {
  const openId = useOpenFileId();
  return useStoreSelection(imageFiles, (list) => list?.find(({ id }) => id === openId));
}
