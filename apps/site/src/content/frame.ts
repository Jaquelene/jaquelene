export const campaigns = [
  {
    title: "The Ember Guild",
    time: "Now",
    cover: "bg-[radial-gradient(circle_at_50%_115%,#fbbf24,#c2410c_30%,#3b0764_75%)]",
  },
  {
    title: "Salt and Lanterns",
    time: "Yesterday",
    cover: "bg-[radial-gradient(circle_at_30%_20%,#e0f2fe,#0e7490_45%,#082f49)]",
  },
  {
    title: "Night Train to Varo",
    time: "3 days ago",
    cover: "bg-[linear-gradient(#1e1b4b,#6d28d9_60%,#f472b6)]",
  },
  {
    title: "The Glass Orchard",
    time: "Last week",
    cover: "bg-[radial-gradient(circle_at_70%_30%,#d9f99d,#15803d_45%,#052e16)]",
  },
];

export const story = {
  setting: "Rain-soaked intrigue in the free city of Varo.",
  you: "Kael, a courier with debts",
  knowledge: ["Varo", "Guildmaster Ryn", "The Duke's seal", "Kael"],
  turns: [
    {
      role: "narrator",
      text: "Rain hammers the guildhall roof. Ryn slides a sealed letter across the table, her eyes never leaving yours.",
    },
    {
      role: "narrator",
      text: "“The Duke wants this delivered before dawn,” she says. “Nobody can know it came from us.”",
    },
    { role: "player", text: "I turn the letter over, looking for a seal I recognise." },
    {
      role: "narrator",
      text: "Wax the colour of old blood. A crown, and beneath it a serpent swallowing its own tail. You’ve seen it once before, the night your brother vanished",
    },
  ],
};
