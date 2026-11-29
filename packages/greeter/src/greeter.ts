import { Context, Effect, Layer } from "effect";

export class Greeter extends Context.Service<
  Greeter,
  {
    readonly greet: Effect.Effect<string>;
  }
>()("@jaquelene/greeter/Greeter") {
  static readonly layer = Layer.succeed(Greeter, {
    greet: Effect.succeed("Hello world"),
  });
}
