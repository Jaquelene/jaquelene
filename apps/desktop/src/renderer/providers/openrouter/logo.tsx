import grape from "#renderer/providers/openrouter/assets/glyph-grape.svg";
import volt from "#renderer/providers/openrouter/assets/glyph-volt.svg";

export function OpenRouterLogo() {
  return (
    <picture className="shrink-0">
      <source media="(prefers-color-scheme: dark)" srcSet={volt} />
      <img className="w-4" src={grape} alt="" />
    </picture>
  );
}
