import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { useMatches } from "@tanstack/react-router";
import { Fragment } from "react";

export function PageTitle() {
  const titledMatches = useMatches().filter(({ staticData }) => staticData.title);

  return (
    <div className="flex min-w-0 items-center gap-1">
      <h1 className="flex min-w-0 items-center gap-1">
        {titledMatches.map(({ routeId, staticData }, index) => (
          <Fragment key={routeId}>
            {index > 0 && (
              <HugeiconsIcon
                aria-hidden
                icon={ArrowRight01Icon}
                className="size-4 shrink-0 text-muted"
              />
            )}
            <span className="truncate not-last:shrink-0 not-last:text-muted last:font-medium">
              {staticData.title}
            </span>
          </Fragment>
        ))}
      </h1>
      {titledMatches.at(-1)?.staticData.titleActions}
    </div>
  );
}
