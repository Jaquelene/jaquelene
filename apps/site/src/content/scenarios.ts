import { placeholderArt } from "@jaquelene/ui/placeholder-art";

export interface Scenario {
  title: string;
  scale: string;
  line: string;
  cover: string;
  cast: string[];
}

export const oneOnOne: Scenario = {
  title: "Last Call",
  scale: "Just the two of you",
  line: "A diner, a waitress, your usual.",
  cover: placeholderArt("Last Call"),
  cast: ["June"],
};

export const mystery: Scenario = {
  title: "Night Train to Varo",
  scale: "Seven suspects",
  line: "One of them did it.",
  cover: placeholderArt("moon"),
  cast: ["Odile", "Bram", "Vey", "Pell", "Marguerite", "Tomas", "Conductor"],
};

export const campaign: Scenario = {
  title: "The Ember Guild",
  scale: "A whole city",
  line: "Guilds, a Duke, a flooding sea, and a debt you can’t pay.",
  cover: placeholderArt("The Ember Guild"),
  cast: [
    "Ryn",
    "Duke Aurel",
    "Ilse",
    "Corvin",
    "Sable",
    "Tam",
    "Wren",
    "Oskar",
    "Harbourmaster",
    "Lio",
    "Saffi",
    "Bastien",
    "Nell",
    "Grieve",
    "Amara",
    "Joss",
  ],
};
