import { constants } from "node:fs";
import { access } from "node:fs/promises";
import { homedir } from "node:os";
import { delimiter, join } from "node:path";
import { Effect, Schema } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";
import { ClaudeError } from "./error.ts";

const minimumVersion = [2, 1, 329];
const executableName = process.platform === "win32" ? "claude.exe" : "claude";
const localInstall = join(homedir(), ".claude", "local", executableName);

export interface ClaudeOptions {
  readonly cwd: string;
  readonly env: Readonly<Record<string, string | undefined>>;
}

export interface ClaudeAccount {
  readonly isOnPlan: boolean;
}

const AuthStatus = Schema.fromJsonString(
  Schema.Struct({ loggedIn: Schema.Boolean, subscriptionType: Schema.optional(Schema.String) }),
);

export function hasPlan({ subscriptionType }: { readonly subscriptionType?: string }) {
  return subscriptionType !== undefined;
}

function isSupported(output: string) {
  const version = /(\d+)\.(\d+)\.(\d+)/.exec(output)?.slice(1).map(Number) ?? [];
  const difference = minimumVersion.map((part, index) => (version[index] ?? -1) - part);
  return (difference.find((part) => part !== 0) ?? 0) >= 0;
}

function isExecutable(path: string) {
  return access(path, constants.X_OK).then(
    () => true,
    () => false,
  );
}

export const findExecutable = ({ env }: ClaudeOptions) =>
  Effect.flatMap(
    Effect.promise(async () => {
      const folders = env.PATH?.split(delimiter).filter(Boolean) ?? [];
      for (const path of [...folders.map((folder) => join(folder, executableName)), localInstall]) {
        if (await isExecutable(path)) return path;
      }
      return null;
    }),
    (path) =>
      path ? Effect.succeed(path) : Effect.fail(new ClaudeError({ reason: "NotInstalled" })),
  );

export const readAccount = Effect.fnUntraced(function* (options: ClaudeOptions) {
  const executable = yield* findExecutable(options);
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
  const account: ClaudeAccount | null = status.loggedIn ? { isOnPlan: hasPlan(status) } : null;
  return account;
});
