import fs from "node:fs";
import path from "node:path";
import { Effect, Logger } from "effect";
import { app } from "electron";

const maxBytes = 1024 * 1024;

const makeFileLogger = Effect.sync(() => {
  const directory = app.getPath("logs");
  const file = path.join(directory, "main.log");

  return Logger.map(Logger.formatLogFmt, (line) => {
    try {
      const size = fs.statSync(file, { throwIfNoEntry: false })?.size ?? 0;
      if (size >= maxBytes) fs.renameSync(file, path.join(directory, "main.old.log"));
      fs.appendFileSync(file, `${line}\n`);
    } catch (error) {
      console.error(error);
    }
  });
});

export const layerLog = Logger.layer([Logger.defaultLogger, makeFileLogger]);

export function logFailure(message: string, error: unknown) {
  return Effect.logError(`${message}: ${String(error).split("\n", 1)[0]}`);
}
