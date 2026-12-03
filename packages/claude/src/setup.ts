import { Effect, Schema } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";
import { ClaudeError } from "./error.ts";

const minimumVersion = [2, 1, 329];

export interface ClaudeOptions {
  readonly executable: string | null;
  readonly cwd: string;
  readonly env: Record<string, string>;
}

const AuthStatus = Schema.fromJsonString(Schema.Struct({ loggedIn: Schema.Boolean }));

function isSupported(output: string) {
  const version = /(\d+)\.(\d+)\.(\d+)/.exec(output)?.slice(1).map(Number) ?? [];
  const difference = minimumVersion.map((part, index) => (version[index] ?? -1) - part);
  return (difference.find((part) => part !== 0) ?? 0) >= 0;
}

export const requireExecutable = ({ executable }: ClaudeOptions) =>
  executable
    ? Effect.succeed(executable)
    : Effect.fail(new ClaudeError({ reason: "NotInstalled" }));

export const checkSignedIn = Effect.fnUntraced(function* (options: ClaudeOptions) {
  const executable = yield* requireExecutable(options);
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const run = (args: ReadonlyArray<string>) =>
    spawner
      .string(ChildProcess.make(executable, args, { env: options.env, extendEnv: false }))
      .pipe(Effect.mapError(() => new ClaudeError({ reason: "NotInstalled" })));

  if (!isSupported(yield* run(["--version"]))) {
    return yield* new ClaudeError({ reason: "Outdated" });
  }
  const status = yield* run(["auth", "status", "--json"]).pipe(
    Effect.flatMap(Schema.decodeUnknownEffect(AuthStatus)),
    Effect.mapError(() => new ClaudeError({ reason: "Failed" })),
  );
  return status.loggedIn;
});
