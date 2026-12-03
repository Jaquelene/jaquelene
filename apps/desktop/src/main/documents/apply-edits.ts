import { Result } from "effect";

export interface DocumentEdit {
  readonly find: string;
  readonly replace: string;
}

const excerptLength = 60;

function excerpt(text: string) {
  return JSON.stringify(text.length > excerptLength ? `${text.slice(0, excerptLength)}…` : text);
}

export function applyEdits(
  text: string,
  edits: ReadonlyArray<DocumentEdit>,
): Result.Result<string, string> {
  let result = text;
  for (const { find, replace } of edits) {
    if (find === "") return Result.fail("Each edit needs text to find.");
    const first = result.indexOf(find);
    if (first === -1) return Result.fail(`Couldn’t find ${excerpt(find)} in the document.`);
    if (result.indexOf(find, first + 1) !== -1) {
      return Result.fail(`${excerpt(find)} appears more than once. Include more surrounding text.`);
    }
    result = result.slice(0, first) + replace + result.slice(first + find.length);
  }
  return Result.succeed(result);
}
