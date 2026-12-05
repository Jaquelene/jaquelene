import { createFileRoute } from "@tanstack/react-router";
import { ShelfPage } from "#renderer/shelf/shelf-page.tsx";

export const Route = createFileRoute("/_main/")({
  staticData: { title: "Campaigns" },
  component: ShelfPage,
});
