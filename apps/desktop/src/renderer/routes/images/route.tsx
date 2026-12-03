import { createFileRoute } from "@tanstack/react-router";
import { SectionLayout } from "#renderer/app-shell/section-layout.tsx";
import { assets } from "#renderer/assets/assets.ts";
import { findImageFilter, type ImageFilterId } from "#renderer/images/image-filters.ts";
import { ImagesPage } from "#renderer/images/images-page.tsx";
import { ImagesSidebar } from "#renderer/images/images-sidebar.tsx";

export const Route = createFileRoute("/images")({
  staticData: { sidebar: <ImagesSidebar />, title: "Images" },
  validateSearch: (search): { show?: ImageFilterId } => {
    const { show } = findImageFilter(search.show);
    return show === undefined ? {} : { show };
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
