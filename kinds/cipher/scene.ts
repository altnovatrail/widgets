// A scene of the kind cipher, the code key: the signs it draws; the key, lines each a value — a
// letter or a digit of the lesson's language — and its code of signs; a note of codes to read, a
// sign of a code smudged where rain hid it, and a word to write by it, each with slots under it
// where the scene lays them; the row of options of words or strips, which a tap chooses from or which only
// stands to be seen; and at most one goal, answered on the core of constraints as the scene is read.
import { array, isObject, object, pointer } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { idPattern, maxIdLength } from "../line/things.js";
import { type Goal, readGoal, SMUDGE } from "./goals.js";
import { readSigns, type Sign } from "./signs.js";

/** The most lines of a key: two columns of three on a phone. */
export const maxLines = 6;

/** The most signs of one code. */
export const maxCode = 3;

/** The most codes of a note or of a strip, and the most letters of a word. */
export const maxCodes = 4;

/** The most things of the row of options. */
export const maxBox = 6;

/** The longest word of the row of options, in characters. */
export const maxText = 8;

/** A line of the key: its value, one character, and its code, the signs by their IDs. */
export interface Line {
  readonly value: string;
  readonly code: readonly string[];
}

/** A thing of the row of options: a word, or a strip of codes; each by its ID, its part "box-<id>". */
export type Thing =
  | { readonly id: string; readonly text: string }
  | { readonly id: string; readonly strip: readonly (readonly string[])[] };

export interface Scene {
  readonly signs: ReadonlyMap<string, Sign>;
  /** The key's lines in the scene's order, each the part "key-<n>" from 1. */
  readonly key: readonly Line[];
  /**
   * The note's codes in order, each its signs by their IDs, a smudged sign "?"; null where the
   * scene has no note.
   */
  readonly note: readonly (readonly string[])[] | null;
  /** The word to write, its letters in order, each a line's value; null where it has none. */
  readonly word: readonly string[] | null;
  /** Whether a slot lies under each code of the note, which a line of the key fills. */
  readonly read: boolean;
  /** Whether a slot lies under each letter of the word, which a line of the key fills. */
  readonly write: boolean;
  /** The row of options, its things in the order it shows them, all words or all strips; null where none. */
  readonly box: readonly Thing[] | null;
  /**
   * Whether a tap on a thing of the box chooses it; false where the box only stands to be seen, as
   * a lesson's step that writes in slots lays the strips a step before it rang. True with no box.
   */
  readonly choose: boolean;
  readonly goal: Goal | null;
}

/**
 * A code of signs the scene names, 1 to maxCode, or undefined with its errors added; in a note, a
 * sign may be smudged, "?".
 */
function readCode(
  value: unknown,
  path: string,
  signs: ReadonlyMap<string, Sign>,
  errors: SceneError[],
  smudged = false,
): string[] | undefined {
  const items = array(value, path, errors, 1, maxCode);
  if (items === undefined) return undefined;
  const before = errors.length;
  items.forEach((item, i) => {
    if (typeof item !== "string" || !(signs.has(item) || (smudged && item === SMUDGE))) {
      const message = smudged
        ? `the ID of a sign of the scene's signs, or "${SMUDGE}" for a smudged one`
        : "the ID of a sign of the scene's signs";
      errors.push({ path: pointer(path, i), message });
    }
  });
  return errors.length > before ? undefined : (items as string[]);
}

/** One character, not a space: a value of the key, which the scene gives in its language. */
const oneCharacter = (value: unknown): value is string =>
  typeof value === "string" && [...value].length === 1 && /\S/.test(value);

/** The key: 1 to maxLines lines, no two of one value or of one code. */
function readKey(
  value: unknown,
  signs: ReadonlyMap<string, Sign>,
  errors: SceneError[],
): Line[] | undefined {
  const items = array(value, "/key", errors, 1, maxLines);
  if (items === undefined) return undefined;
  const before = errors.length;
  const lines: Line[] = [];
  items.forEach((item, i) => {
    const at = pointer("/key", i);
    const o = object(item, at, errors, ["value", "code"]);
    if (o === undefined) return;
    const code = readCode(o.code, pointer(at, "code"), signs, errors);
    if (!oneCharacter(o.value)) {
      errors.push({ path: pointer(at, "value"), message: "one character, not a space" });
    } else if (lines.some((line) => line.value === o.value)) {
      errors.push({ path: pointer(at, "value"), message: "a value no line before has" });
    }
    if (code !== undefined && lines.some((line) => line.code.join() === code.join())) {
      errors.push({ path: pointer(at, "code"), message: "a code no line before has" });
    }
    if (code !== undefined && oneCharacter(o.value)) lines.push({ value: o.value, code });
  });
  return errors.length > before ? undefined : lines;
}

/** Codes in order, 1 to maxCodes, as a note, a sign of it maybe smudged, or a strip gives them. */
function readCodes(
  value: unknown,
  path: string,
  signs: ReadonlyMap<string, Sign>,
  errors: SceneError[],
  smudged = false,
): string[][] | undefined {
  const items = array(value, path, errors, 1, maxCodes);
  if (items === undefined) return undefined;
  const before = errors.length;
  const codes = items.map(
    (item, i) => readCode(item, pointer(path, i), signs, errors, smudged) ?? [],
  );
  return errors.length > before ? undefined : codes;
}

/** The word to write: 1 to maxCodes letters, each a value of the key. */
function readWord(value: unknown, key: readonly Line[] | undefined, errors: SceneError[]) {
  const letters = typeof value === "string" ? [...value] : [];
  if (letters.length < 1 || letters.length > maxCodes) {
    errors.push({ path: "/word", message: `a word of 1 to ${maxCodes} letters` });
    return undefined;
  }
  // A key not read names no values: the letters are checked against it once it is.
  if (key === undefined) return letters;
  const lacking = letters.filter((letter) => !key.some((line) => line.value === letter));
  if (lacking.length > 0) {
    errors.push({
      path: "/word",
      message: `a word whose every letter is a value of the key: ${lacking.join(", ")} is none`,
    });
    return undefined;
  }
  return letters;
}

/** Whether slots are laid under the note or the word, only beside it; or undefined with an error. */
function readSlots(
  input: Record<string, unknown>,
  name: "read" | "write",
  errors: SceneError[],
): boolean | undefined {
  const value = input[name];
  if (value === undefined) return false;
  if (typeof value !== "boolean") {
    errors.push({ path: `/${name}`, message: "true or false" });
    return undefined;
  }
  const beside = name === "read" ? "note" : "word";
  if (input[beside] === undefined) {
    errors.push({ path: `/${name}`, message: `slots only beside the ${beside}` });
    return undefined;
  }
  return value;
}

/** A thing of the row of options, a word or a strip, or undefined with its errors added. */
function readThing(
  value: unknown,
  path: string,
  signs: ReadonlyMap<string, Sign>,
  errors: SceneError[],
): Thing | undefined {
  const strip = isObject(value) && Object.hasOwn(value, "strip");
  const o = object(value, path, errors, ["id", strip ? "strip" : "text"]);
  if (o === undefined) return undefined;
  const before = errors.length;
  const id = o.id;
  if (typeof id !== "string" || id.search(idPattern) === -1 || id.length > maxIdLength) {
    errors.push({
      path: pointer(path, "id"),
      message: `an ID in kebab-case, at most ${maxIdLength} characters`,
    });
  }
  if (strip) {
    const codes = readCodes(o.strip, pointer(path, "strip"), signs, errors);
    return codes === undefined || errors.length > before
      ? undefined
      : { id: id as string, strip: codes };
  }
  const text = o.text;
  if (typeof text !== "string" || !/\S/.test(text) || [...text].length > maxText) {
    errors.push({
      path: pointer(path, "text"),
      message: `a word of 1 to ${maxText} characters, not only spaces`,
    });
  }
  return errors.length > before ? undefined : { id: id as string, text: text as string };
}

/** What tells two things of the box apart: a word's text, or a strip's codes. */
const thingText = (thing: Thing): string =>
  "text" in thing ? thing.text : JSON.stringify(thing.strip);

/** The row of options: 1 to maxBox things, all words or all strips, no two of one ID or alike. */
function readBox(
  value: unknown,
  signs: ReadonlyMap<string, Sign>,
  errors: SceneError[],
): Thing[] | undefined {
  const items = array(value, "/box", errors, 1, maxBox);
  if (items === undefined) return undefined;
  const before = errors.length;
  const things: Thing[] = [];
  items.forEach((item, i) => {
    const at = pointer("/box", i);
    const thing = readThing(item, at, signs, errors);
    if (thing === undefined) return;
    const first = things[0];
    if (first !== undefined && "text" in first !== "text" in thing) {
      errors.push({
        path: at,
        message: "a thing of the form of the first: all words or all strips",
      });
    } else if (things.some((other) => other.id === thing.id)) {
      errors.push({ path: pointer(at, "id"), message: "an ID no thing before has" });
    } else if (things.some((other) => thingText(other) === thingText(thing))) {
      errors.push({ path: at, message: "a thing like no thing before it" });
    } else {
      things.push(thing);
    }
  });
  return errors.length > before ? undefined : things;
}

/**
 * Whether a tap on a thing of the box chooses it: `false`, its one value, as sums has it, only
 * beside the box and a row of slots, which the taps on the panel then fill; or undefined with its
 * error added.
 */
function readChoose(input: Record<string, unknown>, errors: SceneError[]): boolean | undefined {
  if (input.choose === undefined) return true;
  if (input.choose !== false) {
    errors.push({ path: "/choose", message: "false, its one value: a thing takes no choice" });
    return undefined;
  }
  if (input.box === undefined) {
    errors.push({ path: "/choose", message: "false only beside the row of options" });
    return undefined;
  }
  if (input.read !== true && input.write !== true) {
    errors.push({ path: "/choose", message: "false only beside slots under the note or the word" });
    return undefined;
  }
  return false;
}

/**
 * A scene of cipher as its schema has it, or every error it names. Beyond the schema it refuses a
 * sign named by no ID of the scene's signs, two signs alike, two lines of one value or one code, a
 * word with a letter the key has no line for, two things of the box of one ID or alike, a box of
 * words and strips together, and a goal the scene cannot answer: a note the key reads no way or
 * more than one, a box that holds no word or two the note says, or could say where a sign of it is
 * smudged, or says once its one code no line has is mended, a note with no such code or two, a
 * code no line is one sign from, or no strip or two that write the word, a sign to count the
 * scene's signs lack, and a box that takes no tap beside a goal a thing of it answers.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  if (!isObject(input)) return { ok: false, errors: [{ path: "", message: "an object" }] };
  const members = ["note", "word", "read", "write", "box", "choose", "goal"];
  if (object(input, "", errors, ["signs", "key"], members) === undefined) {
    return { ok: false, errors };
  }
  const signs = readSigns(input.signs, errors);
  if (signs === undefined) return { ok: false, errors };
  const key = readKey(input.key, signs, errors);
  const note =
    input.note === undefined ? null : readCodes(input.note, "/note", signs, errors, true);
  const word = input.word === undefined ? null : readWord(input.word, key, errors);
  const read = readSlots(input, "read", errors);
  const write = readSlots(input, "write", errors);
  const box = input.box === undefined ? null : readBox(input.box, signs, errors);
  const choose = readChoose(input, errors);
  if (
    key === undefined ||
    note === undefined ||
    word === undefined ||
    read === undefined ||
    write === undefined ||
    box === undefined ||
    choose === undefined ||
    errors.length > 0
  ) {
    return { ok: false, errors };
  }
  const scene = { signs, key, note, word, read, write, box, choose };
  const goal = input.goal === undefined ? null : readGoal(input.goal, scene, errors);
  if (goal === undefined) return { ok: false, errors };
  // A goal a thing of the box answers is met where it is chosen, which no tap could do here.
  if (!choose && goal !== null && "thing" in goal) {
    errors.push({ path: "/choose", message: "left out beside a goal a thing of the box answers" });
    return { ok: false, errors };
  }
  return { ok: true, scene: { ...scene, goal } };
}
