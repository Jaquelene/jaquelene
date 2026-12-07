export type Kind = "you" | "place" | "faction" | "person" | "secret" | "lore";

export interface Piece {
  kind: Kind;
  name: string;
  note: string;
  x: number;
  z: number;
  y: number;
}

export const character = { name: "Luna", role: "AI companion" };

export const pieces: Piece[] = [
  { kind: "person", name: "Luna", note: "the innkeeper", x: -36, z: -50, y: 0 },
  { kind: "you", name: "Kael", note: "a courier with debts", x: 0, z: -50, y: 0 },
  { kind: "place", name: "Varo", note: "a free city in the rain", x: -15, z: -400, y: 4 },
  { kind: "faction", name: "The Ember Guild", note: "couriers and spies", x: 36, z: -50, y: 0 },
  { kind: "person", name: "The Duke", note: "who rules Varo", x: 15, z: -400, y: 4 },
  { kind: "secret", name: "The Duke’s letter", note: "sealed, unread", x: 44, z: -400, y: 4 },
  { kind: "lore", name: "The Great Flood", note: "fifty years ago", x: -44, z: -400, y: 4 },
];
