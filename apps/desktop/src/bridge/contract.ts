export const greetChannel = "greet";

export interface Bridge {
  readonly greet: () => Promise<string>;
}
