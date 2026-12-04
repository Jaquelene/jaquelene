import { Effect, Schema } from "effect";
import { SqlSchema as EffectSqlSchema } from "effect/sql";

type SnakeColumn<Row> = Extract<keyof Row, `${string}_${string}`>;

type CamelResult<Res extends Schema.Constraint> = [SnakeColumn<Res["Encoded"]>] extends [never]
  ? unknown
  : `Rows arrive camelCased: rename ${SnakeColumn<Res["Encoded"]>}`;

interface Options<Req extends Schema.Constraint, Res extends Schema.Constraint, E, R> {
  readonly Request: Req;
  readonly Result: Res & CamelResult<Res>;
  readonly execute: (request: Req["Encoded"]) => Effect.Effect<ReadonlyArray<unknown>, E, R>;
}

export const SqlSchema = {
  findAll: <Req extends Schema.Constraint, Res extends Schema.Constraint, E, R>(
    options: Options<Req, Res, E, R>,
  ) => EffectSqlSchema.findAll<Req, Res, E, R>(options),
  findOne: <Req extends Schema.Constraint, Res extends Schema.Constraint, E, R>(
    options: Options<Req, Res, E, R>,
  ) => EffectSqlSchema.findOne<Req, Res, E, R>(options),
  findOneOption: <Req extends Schema.Constraint, Res extends Schema.Constraint, E, R>(
    options: Options<Req, Res, E, R>,
  ) => EffectSqlSchema.findOneOption<Req, Res, E, R>(options),
};

export function decodeRows<Res extends Schema.Constraint>(Result: Res & CamelResult<Res>) {
  const decode = Schema.decodeUnknownEffect(Schema.Array(Result));
  return <E, R>(rows: Effect.Effect<ReadonlyArray<unknown>, E, R>) =>
    Effect.flatMap(rows, (unknownRows) => Effect.orDie(decode(unknownRows)));
}
