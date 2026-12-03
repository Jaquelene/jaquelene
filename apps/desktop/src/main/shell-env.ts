import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { Effect } from "effect";
import { byPlatform } from "#main/platform.ts";

const marker = "__JAQUELENE_PATH__";
const timeout = 5_000;

const defaultShell = byPlatform<string | undefined>({
  mac: "/bin/zsh",
  windows: undefined,
  linux: "/bin/sh",
});

function readLoginPath(shell: string) {
  return Effect.tryPromise(async () => {
    const { stdout } = await promisify(execFile)(
      shell,
      ["-ilc", `printf '${marker}%s${marker}' "$PATH"`],
      { timeout },
    );
    return stdout.split(marker)[1];
  });
}

export const loginShellEnv = defaultShell
  ? readLoginPath(process.env.SHELL || defaultShell).pipe(
      Effect.tapError((error) => Effect.logWarning("Couldn't read the login shell's PATH", error)),
      Effect.orElseSucceed(() => undefined),
      Effect.map((path) => ({ ...process.env, PATH: path || process.env.PATH })),
    )
  : Effect.succeed(process.env);
