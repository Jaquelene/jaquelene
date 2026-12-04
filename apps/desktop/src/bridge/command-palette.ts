export const commandPaletteShortcuts = {
  create: { key: "n", command: true },
  search: { key: "k", command: true },
  campaigns: { key: "o", command: true },
} as const;

export type CommandPaletteMode = keyof typeof commandPaletteShortcuts;

export function isCommandPaletteMode(value: unknown): value is CommandPaletteMode {
  return typeof value === "string" && Object.hasOwn(commandPaletteShortcuts, value);
}
