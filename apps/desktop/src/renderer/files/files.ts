import { linkOptions } from "@tanstack/react-router";

export function fileLink(fileId: string) {
  return linkOptions({ to: "/files/$fileId", params: { fileId } });
}
