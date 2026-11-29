import type { Brand } from "#bridge/providers.ts";
import { logos } from "#renderer/brands/logos.ts";

export function BrandLogo({ brand: { id, name } }: { brand: Brand }) {
  const logo = logos[id];

  switch (logo?.type) {
    case "color":
      return (
        <picture className="shrink-0">
          <source media="(prefers-color-scheme: dark)" srcSet={logo.dark} />
          <img className="size-4 object-contain" src={logo.light} alt="" />
        </picture>
      );
    case "monochrome":
      return (
        <span
          aria-hidden
          className="size-4 shrink-0 bg-foreground"
          style={{ mask: `url("${logo.src}") center / contain no-repeat` }}
        />
      );
    default:
      return (
        <span
          aria-hidden
          className="grid size-4 shrink-0 place-items-center rounded-sm bg-selected text-[0.625rem] leading-none font-medium text-foreground uppercase"
        >
          {name.charAt(0)}
        </span>
      );
  }
}
