import { createFileRoute } from "@tanstack/react-router";
import { assets } from "#renderer/assets/assets.ts";
import { ShelfPage } from "#renderer/shelf/shelf-page.tsx";

export const Route = createFileRoute("/_main/")({
  staticData: { title: "Play" },
  loader: () => assets.load(),
  component: ShelfPage,
});
