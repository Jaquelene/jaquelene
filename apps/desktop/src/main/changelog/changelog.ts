import { Cache, Context, Effect, Exit, Layer, Schedule } from "effect";
import { HttpClient } from "effect/http";
import type { ReleaseNotes } from "#bridge/release-notes.ts";
import { parseChangelog } from "#main/changelog/parse-changelog.ts";
import { logFailure } from "#main/log.ts";

const changelogsUrl = "https://raw.githubusercontent.com/Jaquelene/jaquelene";
const cachedChangelogs = 2;

export class Changelog extends Context.Service<
  Changelog,
  { readonly getReleaseNotes: (from: string, to: string) => Effect.Effect<ReleaseNotes | null> }
>()("@jaquelene/desktop/Changelog") {
  static readonly layer = Layer.effect(Changelog)(
    Effect.gen(function* () {
      const http = HttpClient.filterStatusOk(yield* HttpClient.HttpClient);

      const changelogs = yield* Cache.makeWith(
        (version: string) =>
          http.get(`${changelogsUrl}/v${version}/CHANGELOG.md`).pipe(
            Effect.flatMap((response) => response.text),
            Effect.provideService(HttpClient.TracerPropagationEnabled, false),
            Effect.timeout("10 seconds"),
            Effect.retry({ schedule: Schedule.exponential("1 second"), times: 3 }),
          ),
        {
          capacity: cachedChangelogs,
          timeToLive: (exit) => (Exit.isSuccess(exit) ? "Infinity" : 0),
        },
      );

      return Changelog.of({
        getReleaseNotes: (from, to) =>
          Cache.get(changelogs, to).pipe(
            Effect.map((changelog) => {
              const changes = parseChangelog(changelog, from);
              if (!changes || changes.features.length + changes.fixes.length === 0) return null;
              return { from, to, ...changes };
            }),
            Effect.catch((error) =>
              Effect.as(logFailure(`Couldn't load the release notes for ${to}`, error), null),
            ),
          ),
      });
    }),
  );
}
