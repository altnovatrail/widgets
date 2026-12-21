// The goals of a code key, each answered on the core of constraints, never by a search of the
// kind's own: a note is a problem of a variable for each code, its values the key's lines, and for
// each code a constraint `match` of the lines whose code is like the one drawn, a smudged sign
// like any, the clue the code's part; a word to write is one of a variable for each letter, held
// by `in` to the lines of its value. A word of the row of options reads the note where, each letter held
// besides to the lines of its value, the problem keeps a solution; a strip of the box writes the
// word where, each letter held besides to the lines of its code, the word's problem keeps one. A
// note mended is the same problem with its one code no line has let differ from a line by one
// sign, the core's `match` relaxed, never a change of signs the kind tries. The core's derivation
// names each code or letter with the line it fixes, in order, which a hint and a walkthrough show;
// the signs a word's code takes are counted off the lines it fixes.
import {
  type Constraint,
  constraintsLimit,
  derive,
  matches,
  type Problem,
  type Step,
  solve,
} from "../../cores/constraints.js";
import { isObject, object } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import type { Line, Scene, Thing } from "./scene.js";

/** A line's part, from 1. */
export const linePart = (index: number): string => `key-${index + 1}`;

/** A code's part, from 1. */
export const codePart = (index: number): string => `note-${index + 1}`;

/** A letter's part, from 1. */
export const letterPart = (index: number): string => `word-${index + 1}`;

/** A thing's part in the row of options. */
export const thingPart = (id: string): string => `box-${id}`;

/** What the goals read of a scene: all but its goal. */
export type Coded = Omit<Scene, "goal">;

/** A sign of a note's code that a smudge hides: any sign of its place. */
export const SMUDGE = "?";

/** A code as the core's row: each sign by its place among the scene's signs, a smudge null. */
function rowOf(scene: Coded, code: readonly string[]): (number | null)[] {
  const ids = [...scene.signs.keys()];
  return code.map((sign) => (sign === SMUDGE ? null : ids.indexOf(sign)));
}

/** The key's codes as the core's rows, by the line: a line's code has no smudge. */
const keyRows = (scene: Coded): number[][] =>
  scene.key.map((line) => rowOf(scene, line.code) as number[]);

/**
 * A code drawn as the constraint of its variable: the lines whose code is like it, sign for sign,
 * a smudged sign like any, and with `most` 1, a code mended, those that differ from it by one sign.
 */
export const codeHeld = (
  scene: Coded,
  variable: number,
  code: readonly string[],
  most = 0,
): Constraint => ({
  kind: "match",
  variable,
  rows: keyRows(scene),
  pattern: rowOf(scene, code),
  most,
});

/** The lines, by their index, whose code is like the one drawn, as the core's `match` reads it. */
export const linesOfCode = (scene: Coded, code: readonly string[]): number[] => {
  const pattern = rowOf(scene, code);
  return keyRows(scene).flatMap((row, index) => (matches(row, pattern, 0) ? [index] : []));
};

/** The lines, by their index, whose value is the letter. */
export const linesOfLetter = (key: readonly Line[], letter: string): number[] =>
  key.flatMap((line, index) => (line.value === letter ? [index] : []));

/** A problem of the core and the part each variable stands for. */
export interface Made {
  readonly problem: Problem;
  readonly at: readonly string[];
}

/** Every line of the key, the domain of each variable. */
const allLines = (key: readonly Line[]): number[] => key.map((_, index) => index);

/** Each variable held by `in` to its lines. */
const held = (lines: readonly (readonly number[])[]): Constraint[] =>
  lines.map((values, variable) => ({ kind: "in", variable, values }));

/**
 * The note as a problem: a variable for each code, held to the lines of its code; the code mended,
 * by its index, to the lines one sign from it.
 */
export function noteProblem(scene: Coded, note: readonly (readonly string[])[], mended = -1): Made {
  return {
    problem: {
      domains: note.map(() => allLines(scene.key)),
      constraints: note.map((code, index) =>
        codeHeld(scene, index, code, index === mended ? 1 : 0),
      ),
    },
    at: note.map((_, index) => codePart(index)),
  };
}

/** The word as a problem: a variable for each letter, held to the lines of its value. */
export function wordProblem(scene: Coded, word: readonly string[]): Made {
  return {
    problem: {
      domains: word.map(() => allLines(scene.key)),
      constraints: held(word.map((letter) => linesOfLetter(scene.key, letter))),
    },
    at: word.map((_, index) => letterPart(index)),
  };
}

/** A problem with constraints more, the variables and their parts kept. */
export const more = (made: Made, constraints: readonly Constraint[]): Made => ({
  problem: {
    domains: made.problem.domains,
    constraints: [...made.problem.constraints, ...constraints],
  },
  at: made.at,
});

/** Whether a problem with constraints more keeps a solution; undefined past the core's limit. */
function keeps(made: Made, constraints: readonly Constraint[]): boolean | undefined {
  const solved = solve(more(made, constraints).problem, constraintsLimit);
  return "undecided" in solved ? undefined : solved.outcome !== "none";
}

/** Each letter of a word held by `in` to the lines of its value. */
export const lettersHeld = (scene: Coded, letters: readonly string[]): Constraint[] =>
  held(letters.map((letter) => linesOfLetter(scene.key, letter)));

/**
 * Whether a word of the box reads the note, its code mended where one is given: as many letters as
 * codes, and the note's problem, each letter held besides to the lines of its value, keeps a
 * solution; undefined past the core's limit.
 */
export function readsNote(
  scene: Coded,
  note: readonly (readonly string[])[],
  text: string,
  mended = -1,
): boolean | undefined {
  const letters = [...text];
  if (letters.length !== note.length) return false;
  return keeps(noteProblem(scene, note, mended), lettersHeld(scene, letters));
}

/**
 * Whether a strip of the box writes the word: as many codes as letters, and the word's problem,
 * each letter held besides to the lines of its code, keeps a solution; undefined past the core's
 * limit.
 */
export function writesWord(
  scene: Coded,
  word: readonly string[],
  strip: readonly (readonly string[])[],
): boolean | undefined {
  if (strip.length !== word.length) return false;
  return keeps(
    wordProblem(scene, word),
    strip.map((code, letter) => codeHeld(scene, letter, code)),
  );
}

/** How many signs of a code a count takes: every one, or only those of one sign. */
export const signsOf = (code: readonly string[], of: string | null): number =>
  of === null ? code.length : code.filter((sign) => sign === of).length;

/** A step of the derivation as the witness writes it: the code or letter and lines by parts. */
function stepJson(made: Made, step: Step): Json {
  const json: Record<string, Json> = {
    at: made.at[step.variable] as string,
    lost: step.lost.map(linePart),
    left: step.left.map(linePart),
  };
  if ("tried" in step) json.tried = step.tried.map((inner) => stepJson(made, inner));
  return json;
}

/** What the derivation of a problem gives: its one line for each variable, or why there is none. */
type Derivation =
  | { readonly lines: readonly number[]; readonly witness: { readonly [member: string]: Json } }
  | { readonly fault: "undecided" | "open"; readonly at?: undefined }
  | { readonly fault: "contradiction"; readonly at: string };

function derivation(made: Made): Derivation {
  const derived = derive(made.problem, constraintsLimit);
  if ("undecided" in derived) return { fault: "undecided" };
  if (derived.end === "open") return { fault: "open" };
  if (derived.end === "contradiction") {
    const last = derived.steps[derived.steps.length - 1] as Step;
    return { fault: "contradiction", at: made.at[last.variable] as string };
  }
  const lines = derived.domains.map((domain) => domain[0] as number);
  return {
    lines,
    witness: {
      lines: lines.map(linePart),
      steps: derived.steps.map((step) => stepJson(made, step)),
    },
  };
}

/**
 * Why a note gives no one reading, by how its derivation ends. A word's letters are each a line's
 * value, one line apiece, so only a note's derivation ends short of its lines.
 */
function noteFault(fault: Exclude<Derivation, { lines: unknown }>): string {
  if (fault.fault === "undecided") return "a note the core of constraints reads within its limit";
  if (fault.fault === "open") return "a note the key reads one way: two readings differ";
  return `a note whose every code is a line's of the key: ${fault.at} is none`;
}

/**
 * The goal of a scene, with its key read off the scene by the core and the witness that shows it:
 * decode, the word among the options the note says; could-be, the word of the box a note with a smudged
 * sign could say; mend, the word of the box the note says once its one code no line has is mended
 * by a sign; encode, the strip of the box that writes the word; read, every slot under the note
 * filled with the line of its code; write, every slot under the word filled with the line of its
 * letter; length, how many signs the word's code takes, or how many of one sign.
 */
export type Goal =
  | {
      readonly asks: "decode" | "could-be" | "mend" | "encode";
      /** The word of the box the note says, or the strip that writes the word, by its ID. */
      readonly thing: string;
      readonly witness: { readonly [member: string]: Json };
    }
  | {
      readonly asks: "length";
      /** The signs the word's code takes, or those of the one sign. */
      readonly count: number;
      readonly witness: { readonly [member: string]: Json };
    }
  | {
      readonly asks: "read" | "write";
      /** The line each slot holds once filled, by its index, in the order of the slots. */
      readonly lines: readonly number[];
      readonly witness: { readonly [member: string]: Json };
    };

/** The names of the goals, one of which a scene's goal gives. */
export const goalNames = [
  "decode",
  "encode",
  "read",
  "write",
  "length",
  "could-be",
  "mend",
] as const;

type Words = readonly (Thing & { readonly text: string })[];

/** The words of the row of options, where the scene has a note and a box all of words; else undefined. */
function wordsOf(scene: Coded): Words | undefined {
  const { note, box } = scene;
  if (note === null || box === null || !box.every((thing) => "text" in thing)) return undefined;
  return box as Words;
}

/**
 * The note's one code no line has, by its index, which the goal mend reads mended; -1 under any
 * other goal.
 */
export const mendedOf = (scene: Scene): number =>
  scene.goal?.asks === "mend" && scene.note !== null
    ? scene.note.findIndex((code) => linesOfCode(scene, code).length === 0)
    : -1;

/**
 * The words of the box that read the note, its code mended where one is given; undefined past the
 * core's limit, with its error added.
 */
function readers(
  scene: Coded,
  words: Words,
  mended: number,
  path: string,
  errors: SceneError[],
): Words | undefined {
  const note = scene.note as readonly (readonly string[])[];
  const reads = words.map((thing) => readsNote(scene, note, thing.text, mended));
  if (reads.includes(undefined)) {
    errors.push({ path, message: "a box the core of constraints reads within its limit" });
    return undefined;
  }
  return words.filter((_, index) => reads[index] === true);
}

/** The values of the lines a derivation fixes, as one word. */
const readingOf = (scene: Coded, lines: readonly number[]): string =>
  lines.map((line) => (scene.key[line] as Line).value).join("");

/** The word of the box the note says, or undefined with its error added. */
function readDecode(scene: Coded, errors: SceneError[]): Goal | undefined {
  const path = "/goal/decode";
  const words = wordsOf(scene);
  if (words === undefined) {
    errors.push({ path, message: "a note and the row of options of words, one of which it says" });
    return undefined;
  }
  const read = derivation(noteProblem(scene, scene.note as readonly (readonly string[])[]));
  if (!("lines" in read)) {
    errors.push({ path, message: noteFault(read) });
    return undefined;
  }
  const saying = readers(scene, words, -1, path, errors);
  if (saying === undefined) return undefined;
  const thing = saying[0];
  if (thing === undefined || saying.length > 1) {
    const message = `a box that holds one word the note says, ${readingOf(scene, read.lines)}`;
    errors.push({ path: "/box", message });
    return undefined;
  }
  return { asks: "decode", thing: thing.id, witness: read.witness };
}

/**
 * The word of the box a note with a smudged sign could say, or undefined with its error added: the
 * one word that reads it, its witness the note's derivation with that word's letters held besides.
 */
function readCouldBe(scene: Coded, errors: SceneError[]): Goal | undefined {
  const path = "/goal/could-be";
  const words = wordsOf(scene);
  const note = scene.note;
  if (words === undefined || note?.some((code) => code.includes(SMUDGE)) !== true) {
    const message =
      "a note with a smudged sign and the row of options of words, one of which it could say";
    errors.push({ path, message });
    return undefined;
  }
  const saying = readers(scene, words, -1, path, errors);
  if (saying === undefined) return undefined;
  const thing = saying[0];
  if (thing === undefined || saying.length > 1) {
    const found = saying.map((word) => word.text).join(", ") || "none";
    errors.push({
      path: "/box",
      message: `a box that holds one word the note could say: ${found}`,
    });
    return undefined;
  }
  const read = derivation(more(noteProblem(scene, note), lettersHeld(scene, [...thing.text])));
  // The word's letters fix each code's line, so only the core's limit leaves one unfixed.
  if ("lines" in read) return { asks: "could-be", thing: thing.id, witness: read.witness };
  errors.push({ path, message: "a note the core of constraints reads within its limit" });
  return undefined;
}

/** Why a note mended gives no one reading, by how its derivation ends. */
function mendFault(fault: Exclude<Derivation, { lines: unknown }>): string {
  if (fault.fault === "undecided") return "a note the core of constraints reads within its limit";
  if (fault.fault === "open")
    return "a note the key reads one way once mended: two readings differ";
  return `a code one sign from a line of the key: ${fault.at} is none`;
}

/**
 * The word of the box the note says once its one code no line has is mended to the lines one sign
 * from it, or undefined with its error added. Its witness is the mended note's derivation, with the
 * code mended by its part.
 */
function readMend(scene: Coded, errors: SceneError[]): Goal | undefined {
  const path = "/goal/mend";
  const words = wordsOf(scene);
  if (words === undefined) {
    errors.push({
      path,
      message: "a note and the row of options of words, one of which it says mended",
    });
    return undefined;
  }
  const note = scene.note as readonly (readonly string[])[];
  const stray = note.flatMap((code, index) =>
    linesOfCode(scene, code).length === 0 ? [index] : [],
  );
  const mended = stray[0];
  if (mended === undefined || stray.length > 1) {
    const none =
      stray.length === 0 ? "every code is a line's" : `${stray.map(codePart).join(", ")} are none`;
    errors.push({ path, message: `a note with one code no line of the key has: ${none}` });
    return undefined;
  }
  const read = derivation(noteProblem(scene, note, mended));
  if (!("lines" in read)) {
    errors.push({ path, message: mendFault(read) });
    return undefined;
  }
  const saying = readers(scene, words, mended, path, errors);
  if (saying === undefined) return undefined;
  const thing = saying[0];
  if (thing === undefined || saying.length > 1) {
    const reading = readingOf(scene, read.lines);
    errors.push({
      path: "/box",
      message: `a box that holds one word the mended note says, ${reading}`,
    });
    return undefined;
  }
  const witness = { ...read.witness, mended: codePart(mended) };
  return { asks: "mend", thing: thing.id, witness };
}

/**
 * The lines a word's derivation fixes, or undefined with its error added. A word's letters are each
 * a line's value, one line apiece, so only the core's limit could leave one unfixed.
 */
function wordLines(
  scene: Coded,
  word: readonly string[],
  path: string,
  errors: SceneError[],
): Extract<Derivation, { lines: unknown }> | undefined {
  const fixed = derivation(wordProblem(scene, word));
  if ("lines" in fixed) return fixed;
  errors.push({ path, message: "a word the core of constraints reads within its limit" });
  return undefined;
}

/** The strip of the box that writes the word, or undefined with its error added. */
function readEncode(scene: Coded, errors: SceneError[]): Goal | undefined {
  const path = "/goal/encode";
  const { word, box } = scene;
  if (word === null || box === null || !box.every((thing) => "strip" in thing)) {
    errors.push({
      path,
      message: "a word and the row of options of strips, one of which writes it",
    });
    return undefined;
  }
  const strips = box as readonly (Thing & { readonly strip: readonly (readonly string[])[] })[];
  const writes = strips.map((thing) => writesWord(scene, word, thing.strip));
  if (writes.includes(undefined)) {
    errors.push({ path, message: "a box the core of constraints reads within its limit" });
    return undefined;
  }
  // Each letter has one line, so a strip that writes the word is that one code for code: two such
  // strips would be alike, which the box refuses already.
  const thing = strips.find((_, index) => writes[index] === true);
  if (thing === undefined) {
    const message = `a box that holds one strip that writes ${word.join("")}`;
    errors.push({ path: "/box", message });
    return undefined;
  }
  const fixed = wordLines(scene, word, path, errors);
  return fixed && { asks: "encode", thing: thing.id, witness: fixed.witness };
}

/** The sign a count takes, null for every sign, or undefined with its error added. */
function readOf(value: unknown, scene: Coded, errors: SceneError[]): string | null | undefined {
  const path = "/goal/length";
  if (value === true) return null;
  if (!isObject(value)) {
    errors.push({ path, message: 'true, or the sign to count, {"of": …}' });
    return undefined;
  }
  const before = errors.length;
  const o = object(value, path, errors, ["of"]);
  if (o === undefined || errors.length > before) return undefined;
  if (typeof o.of !== "string" || !scene.signs.has(o.of)) {
    errors.push({ path: `${path}/of`, message: "the ID of a sign of the scene's signs" });
    return undefined;
  }
  return o.of;
}

/** How many signs the word's code takes, or of one sign, or undefined with its error added. */
function readLength(value: unknown, scene: Coded, errors: SceneError[]): Goal | undefined {
  const path = "/goal/length";
  const { word } = scene;
  if (word === null) errors.push({ path, message: "a word whose code's signs it counts" });
  const of = readOf(value, scene, errors);
  const fixed =
    word === null || of === undefined ? undefined : wordLines(scene, word, path, errors);
  if (fixed === undefined || of === undefined) return undefined;
  const { lines, witness } = fixed;
  const signs = lines.map((line) => signsOf((scene.key[line] as Line).code, of));
  const count = signs.reduce((sum, n) => sum + n, 0);
  return { asks: "length", count, witness: { ...witness, signs } };
}

/** Every slot under the note or the word filled by the key, or undefined with its error added. */
function readSlots(scene: Coded, asks: "read" | "write", errors: SceneError[]): Goal | undefined {
  const path = `/goal/${asks}`;
  if (!scene[asks]) {
    const under = asks === "read" ? "the note's codes" : "the word's letters";
    errors.push({ path, message: `slots under ${under}: ${asks} true` });
    return undefined;
  }
  const made =
    asks === "read"
      ? noteProblem(scene, scene.note as readonly (readonly string[])[])
      : wordProblem(scene, scene.word as readonly string[]);
  const filled = derivation(made);
  if (!("lines" in filled)) {
    errors.push({ path, message: noteFault(filled) });
    return undefined;
  }
  return { asks, lines: filled.lines, witness: filled.witness };
}

/** The scene's goal, answered on the core, or undefined with its errors added. */
export function readGoal(value: unknown, scene: Coded, errors: SceneError[]): Goal | undefined {
  const path = "/goal";
  const before = errors.length;
  const members = object(value, path, errors, [], [...goalNames]);
  if (members === undefined || errors.length > before) return undefined;
  const named = goalNames.filter((name) => Object.hasOwn(members, name));
  const asks = named[0];
  if (asks === undefined || named.length > 1) {
    errors.push({ path, message: `one goal, ${goalNames.join(", ")}` });
    return undefined;
  }
  if (asks === "length") return readLength(members[asks], scene, errors);
  if (members[asks] !== true) {
    errors.push({ path: `${path}/${asks}`, message: "true" });
    return undefined;
  }
  if (asks === "decode") return readDecode(scene, errors);
  if (asks === "could-be") return readCouldBe(scene, errors);
  if (asks === "mend") return readMend(scene, errors);
  return asks === "encode" ? readEncode(scene, errors) : readSlots(scene, asks, errors);
}
