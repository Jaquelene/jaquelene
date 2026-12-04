import { Effect, Schema } from "effect";

type SnakeColumn<Row> = Extract<keyof Row, `${string}_${string}`>;

type CamelResult<Res extends Schema.Constraint> = [SnakeColumn<Res["Encoded"]>] extends [never]
  ? unknown
  : `Rows arrive camelCased: rename ${SnakeColumn<Res["Encoded"]>}`;

export function decodeRows<Res extends Schema.Constraint>(Result: Res & CamelResult<Res>) {
  const decode = Schema.decodeUnknownEffect(Schema.Array(Result));
  return <E, R>(rows: Effect.Effect<ReadonlyArray<unknown>, E, R>) =>
    Effect.flatMap(rows, (unknownRows) => Effect.orDie(decode(unknownRows)));
}
