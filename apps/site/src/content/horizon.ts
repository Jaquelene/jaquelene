export interface Place {
  title: string;
  genre: string;
  line: string;
  x: number;
  y: number;
}

export const places: Place[] = [
  {
    title: "The Drowned Bell",
    genre: "Ghost story",
    line: "At low tide the chapel rises from the sea, and tonight someone has rung its bell.",
    x: 10,
    y: 70,
  },
  {
    title: "Night Train to Varo",
    genre: "Murder mystery",
    line: "A scream from carriage four, just past midnight.",
    x: 34,
    y: 73,
  },
  {
    title: "Last Call",
    genre: "Slice of life",
    line: "June slides your pie across the counter before you ask.",
    x: 57.7,
    y: 74.5,
  },
  {
    title: "The Last Keeper",
    genre: "Mystery",
    line: "The light has gone out every night this week. Tonight, you keep it.",
    x: 74.4,
    y: 62,
  },
  {
    title: "The Ember Crown",
    genre: "Court intrigue",
    line: "The king is dead, and you were the last to see him alive.",
    x: 93.4,
    y: 60,
  },
];
