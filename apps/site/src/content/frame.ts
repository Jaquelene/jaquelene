import { placeholderArt } from "@jaquelene/ui/placeholder-art";

const playing = {
  title: "The Ember Guild",
  genre: "Fantasy intrigue",
  cover: placeholderArt("The Ember Guild"),
};

export const campaigns = [
  playing,
  { title: "Salt and Lanterns", genre: "Ghost story", cover: placeholderArt("tide") },
  { title: "Night Train to Varo", genre: "Murder mystery", cover: placeholderArt("moon") },
  { title: "The Glass Orchard", genre: "Fairy tale", cover: placeholderArt("apple") },
];

export const story = {
  ...playing,
  setting: "Rain-soaked intrigue in the free city of Varo.",
  you: "Kael, a courier with debts",
  knowledge: ["Varo", "Guildmaster Ryn", "The Duke's seal", "Kael"],
  turns: [
    { by: "player", text: "I shake the rain off my cloak and sit across from her." },
    {
      by: "narrator",
      text: "The guildhall is empty but for the two of you and a fire burning low.",
    },
    {
      by: "narrator",
      text: "Rain hammers the guildhall roof. Ryn slides a sealed letter across the table, her eyes never leaving yours.",
    },
    {
      by: "narrator",
      text: "“The Duke wants this delivered before dawn,” she says. “Nobody can know it came from us.”",
    },
    { by: "player", text: "I turn the letter over, looking for a seal I recognise." },
    {
      by: "narrator",
      text: "Wax the colour of old blood. A crown, and beneath it a serpent swallowing its own tail. You’ve seen it once before, the night your brother vanished.",
    },
  ],
};
