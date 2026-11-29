import { Effect, type Redacted } from "effect";
import { HttpClient, HttpClientRequest } from "effect/http";

const apiUrl = "https://openrouter.ai/api/v1";

export function send(request: HttpClientRequest.HttpClientRequest, key: Redacted.Redacted) {
  return HttpClient.execute(
    request.pipe(HttpClientRequest.prependUrl(apiUrl), HttpClientRequest.bearerToken(key)),
  ).pipe(Effect.provideService(HttpClient.TracerPropagationEnabled, false));
}
