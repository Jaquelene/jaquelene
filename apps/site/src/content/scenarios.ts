import { placeholderArt } from "@jaquelene/ui/placeholder-art";

export const pieces = [
  ["world", "World"],
  ["you", "You play"],
  ["narrator", "Narrator"],
  ["opening", "Opening"],
] as const;

export const scenarios: {
  scale: string;
  title: string;
  cover: string;
  pieces: Record<(typeof pieces)[number][0], string>;
}[] = [
  {
    scale: "Just the two of you",
    title: "Last Call",
    cover: placeholderArt("Last Call"),
    pieces: {
      world: "A diner that never closes, on a highway out of town.",
      you: "A regular who always orders the same pie.",
      narrator: "Plays June, the waitress who remembers everyone.",
      opening: "June slides your pie across the counter before you ask.",
    },
  },
  {
    scale: "A carriage of suspects",
    title: "Night Train to Varo",
    cover: placeholderArt("moon"),
    pieces: {
      world: "An overnight sleeper crossing the mountains.",
      you: "A detective trying to take a holiday.",
      narrator: "Plays all seven passengers, one of them a killer.",
      opening: "A scream from carriage four, just past midnight.",
    },
  },
  {
    scale: "A whole city",
    title: "The Ember Guild",
    cover: placeholderArt("The Ember Guild"),
    pieces: {
      world: "The free city of Varo, its guilds, its Duke and the sea that floods it.",
      you: "Kael, a courier with debts.",
      narrator: "Runs the city: its rivals, its factions and its rain.",
      opening: "A sealed letter slides across the guildhall table.",
    },
  },
];
