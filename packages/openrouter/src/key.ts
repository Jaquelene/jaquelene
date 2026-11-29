import { Data, Effect, Redacted, Schema } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

const keyUrl = "https://openrouter.ai/api/v1/key";
const visibleAscii = /^[\x21-\x7e]+$/;

const KeyResponse = Schema.Struct({
  data: Schema.Struct({
    label: Schema.String,
    is_management_key: Schema.Boolean,
  }),
});

export class KeyError extends Data.TaggedError("KeyError")<{
  readonly reason: "InvalidKey" | "ManagementKey" | "CheckFailed";
}> {}

export const checkKey = Effect.fnUntraced(
  function* (key: Redacted.Redacted) {
    if (!visibleAscii.test(Redacted.value(key))) {
      return yield* new KeyError({ reason: "InvalidKey" });
    }
    const response = yield* HttpClient.execute(
      HttpClientRequest.get(keyUrl).pipe(HttpClientRequest.bearerToken(key)),
    );
    if (response.status === 401) return yield* new KeyError({ reason: "InvalidKey" });

    const { data } = yield* HttpClientResponse.filterStatusOk(response).pipe(
      Effect.flatMap(HttpClientResponse.schemaBodyJson(KeyResponse)),
    );
    if (data.is_management_key) return yield* new KeyError({ reason: "ManagementKey" });
    return { label: data.label };
  },
  Effect.provideService(HttpClient.TracerPropagationEnabled, false),
  Effect.timeout("10 seconds"),
  Effect.mapError((error) =>
    error._tag === "KeyError" ? error : new KeyError({ reason: "CheckFailed" }),
  ),
);
