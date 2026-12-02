import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { Effect } from "effect";

const marker = "__JAQUELENE_PATH__";
const timeout = 5_000;

const readLoginPath = Effect.tryPromise(async () => {
  const shell = process.env.SHELL || "/bin/zsh";
  const { stdout } = await promisify(execFile)(
    shell,
    ["-ilc", `printf '${marker}%s${marker}' "$PATH"`],
    { timeout },
  );
  return stdout.split(marker)[1];
});

export const loginShellEnv = readLoginPath.pipe(
  Effect.tapError((error) => Effect.logWarning("Couldn't read the login shell's PATH", error)),
  Effect.orElseSucceed(() => undefined),
  Effect.map((path) => ({ ...process.env, PATH: path || process.env.PATH })),
);
