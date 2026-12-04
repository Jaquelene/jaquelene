import { createFileRoute } from "@tanstack/react-router";
import { SectionLayout } from "#renderer/app-shell/section-layout.tsx";
import { ImagesPage } from "#renderer/images/images-page.tsx";
import { ImagesSidebar } from "#renderer/images/images-sidebar.tsx";

export const Route = createFileRoute("/images")({
  staticData: { sidebar: <ImagesSidebar />, title: "Images" },
  component: ImagesSection,
});

function ImagesSection() {
  return (
    <SectionLayout>
      <ImagesPage />
    </SectionLayout>
  );
}
