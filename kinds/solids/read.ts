// The readers of an ID and of words that every part of a scene of solids shares: a building, a
// block of cubes, a paper to fold, dice and the things of the box.
import { string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { idPattern, maxIdLength, maxWords } from "../line/things.js";

export const idWhat = `an ID in kebab-case, at most ${maxIdLength} characters`;

/** An ID a member names, by the schema's form of an ID. */
export function readName(value: unknown, path: string, errors: SceneError[]): string | undefined {
  const id = string(value, path, errors, idPattern, idWhat);
  if (id === undefined || id.length <= maxIdLength) return id;
  errors.push({ path, message: idWhat });
  return undefined;
}

/** An ID given to a thing of its own, once among those taken. */
export function readId(
  value: unknown,
  path: string,
  errors: SceneError[],
  taken: Set<string>,
): string | undefined {
  const id = readName(value, path, errors);
  if (id === undefined) return undefined;
  if (taken.has(id)) {
    errors.push({ path, message: "this ID is given twice" });
    return undefined;
  }
  taken.add(id);
  return id;
}

export function readWords(value: unknown, path: string, errors: SceneError[]): string | undefined {
  if (typeof value === "string" && /\S/.test(value) && [...value].length <= maxWords) return value;
  errors.push({ path, message: `words of 1 to ${maxWords} characters, not only spaces` });
  return undefined;
}
