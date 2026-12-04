import { createFileRoute } from "@tanstack/react-router";
import { SectionLayout } from "#renderer/app-shell/section-layout.tsx";
import { assets } from "#renderer/assets/assets.ts";
import { type ImageFilterId, parseImageFilters } from "#renderer/images/image-filters.ts";
import { ImagesPage } from "#renderer/images/images-page.tsx";
import { ImagesSidebar } from "#renderer/images/images-sidebar.tsx";

export const Route = createFileRoute("/images")({
  staticData: { sidebar: <ImagesSidebar />, title: "Images" },
  validateSearch: (search): { used?: ImageFilterId[] } => {
    const used = parseImageFilters(search.used);
    return used.length === 0 ? {} : { used };
  },
  loader: assets.load,
  component: ImagesSection,
});

function ImagesSection() {
  return (
    <SectionLayout>
      <ImagesPage />
    </SectionLayout>
  );
}
