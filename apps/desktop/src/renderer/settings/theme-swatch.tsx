import { systemThemes, type ThemeSetting } from "#bridge/theme.ts";

export function ThemeSwatch({ theme }: { theme: ThemeSetting }) {
  const [accentTheme, textTheme] =
    theme === "system" ? [systemThemes.light, systemThemes.dark] : [theme, theme];

  return (
    <span
      aria-hidden
      className="flex h-5 shrink-0 overflow-hidden rounded-md border border-edge text-xs font-medium"
    >
      <span data-theme={accentTheme} className="flex items-center bg-surface pr-0.5 pl-1.5">
        <span className="size-1.5 rounded-full bg-accent" />
      </span>
      <span
        data-theme={textTheme}
        className="flex items-center bg-surface pr-1.5 pl-0.5 text-foreground"
      >
        Aa
      </span>
    </span>
  );
}
