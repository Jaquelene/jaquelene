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

export interface Choice {
  action: string;
  reply: string;
  choices?: Choice[];
}

const choices: Choice[] = [
  {
    action: "Break the seal and read it.",
    reply:
      "The wax gives with a soft crack. Inside is one line in your brother’s hand: “Don’t trust the Duke. Meet me at the drowned bell.” Across the table, Ryn has gone very still.",
    choices: [
      {
        action: "Ask Ryn about the drowned bell.",
        reply:
          "“A chapel the sea took fifty years ago,” she says slowly. “At low tide you can walk to its doors.” She glances at the window. “Low tide is in an hour.”",
      },
      {
        action: "Pocket the letter and slip out.",
        reply:
          "You step into the rain and pull your hood low. Behind you, the guildhall door creaks open again, and a second pair of boots begins to follow.",
      },
    ],
  },
  {
    action: "Ask Ryn who gave her the letter.",
    reply:
      "Ryn’s fingers tighten around her cup. “A woman in a grey hood. She paid in old crowns, the kind they stopped minting when the Duke took the throne.”",
    choices: [
      {
        action: "Ask what the woman looked like.",
        reply:
          "“Young. A scar through one eyebrow.” Ryn hesitates. “She asked whether you still wear your brother’s ring.” You glance down. You never take it off.",
      },
      {
        action: "Agree to deliver it, for double.",
        reply:
          "Ryn laughs for the first time tonight. “Double, then. But if the Duke’s men stop you, we’ve never met.” A second purse slides across the table, heavier than the first.",
      },
    ],
  },
  {
    action: "Hold the letter to the candle.",
    reply:
      "Heat draws faint brown lines out between the words: a map of the old sewers, ending in a circle marked with the same serpent.",
    choices: [
      {
        action: "Trace the route to its end.",
        reply:
          "The tunnels run beneath the ducal palace, to a room that appears on no official map. Someone has drawn a small, careful cross inside it.",
      },
      {
        action: "Burn it before Ryn sees.",
        reply:
          "The paper curls into ash. When you look up, Ryn is watching you, and her hand is resting on the knife at her belt.",
      },
    ],
  },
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
  choices,
};
