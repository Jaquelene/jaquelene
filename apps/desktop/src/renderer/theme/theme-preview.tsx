import { systemThemes, type ThemeSetting } from "#bridge/theme.ts";

export function ThemePreview({ theme }: { theme: ThemeSetting }) {
  const layers = theme === "system" ? [systemThemes.light, systemThemes.dark] : [theme];

  return (
    <span
      aria-hidden
      className="relative h-5 w-8 shrink-0 overflow-hidden rounded-md border border-edge"
    >
      {layers.map((layer) => (
        <span
          key={layer}
          data-theme={layer}
          className="absolute inset-0 bg-canvas py-0.5 pr-0.5 pl-2 not-first:[clip-path:inset(0_0_0_50%)]"
        >
          <span className="grid h-full content-center gap-0.5 rounded-[3px] bg-control px-0.75 ring-[0.5px] ring-edge">
            <span className="h-0.5 rounded-full bg-foreground" />
            <span className="h-0.5 w-3/5 rounded-full bg-accent" />
          </span>
        </span>
      ))}
    </span>
  );
}
