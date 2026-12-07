// The kind cipher, the code key: a key of lines, each a value and its code of signs, a note of
// codes and a word, with Pip's box of words or strips under them. A tap on a slot under a code or
// a letter, then on a line of the key, fills it — under a code the line's value, under a letter its
// code —, fill, in place of the line there. A tap on a thing of the box with no slot chosen chooses
// it, choose, another moving the choice and the one chosen letting it go. Undo is the shell's.
// The goal decode asks the word of the box the note says, encode the strip that writes the word;
// read and write every slot filled; length how many signs the word's code takes.
import { isObject } from "../../cores/json.js";
import type { Ask, Kind, Played, Read } from "../../cores/kind.js";
import { linePart, linesOfCode, linesOfLetter, thingPart } from "./goals.js";
import { readPart, writePart } from "./parts.js";
import { readScene, type Scene } from "./scene.js";

export type { Scene } from "./scene.js";

/** The line in each slot filled, by the slot's number from 1 as a text, the line by its part. */
export type Slots = { readonly [slot: string]: string };

/**
 * The slots under the note's codes filled, where the scene lays them; those under the word's
 * letters, where it lays them; and the thing of the box chosen, by its ID, or null, where it has a
 * box. Each map holds its slots in their order, so that two orders of the same fills are one JSON.
 * A scene with none of them has the state {}.
 */
export type State = {
  readonly read?: Slots;
  readonly written?: Slots;
  readonly chosen?: string | null;
};

/** A line of the key put into a slot, both by their parts; or a thing of the box chosen by its ID. */
export type Move =
  | { readonly fill: { readonly at: string; readonly line: string } }
  | { readonly choose: string };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/** The slots of a row, under the note's codes or the word's letters, by their parts. */
function slotsOf(scene: Scene, row: "read" | "written"): string[] {
  if (row === "read") return scene.read ? (scene.note ?? []).map((_, i) => readPart(i)) : [];
  return scene.write ? (scene.word ?? []).map((_, i) => writePart(i)) : [];
}

/** The key's lines by their parts. */
const linesOf = (scene: Scene): string[] => scene.key.map((_, i) => linePart(i));

/**
 * The line in each slot of a row a state fills, by the slot's index and the line's; from outside,
 * a slot the scene does not lay or a line the key lacks counts as not filled.
 */
export function filledOf(
  scene: Scene,
  state: State,
  row: "read" | "written",
): ReadonlyMap<number, number> {
  const value: unknown = isObject(state) ? state[row] : undefined;
  const filled = new Map<number, number>();
  if (!isObject(value)) return filled;
  const lines = linesOf(scene);
  slotsOf(scene, row).forEach((_, index) => {
    const line = lines.indexOf(value[String(index + 1)] as string);
    if (line >= 0) filled.set(index, line);
  });
  return filled;
}

/** The thing a state holds chosen; an ID the box lacks counts as none. */
export function chosenOf(scene: Scene, state: State): string | null {
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return scene.box?.some((thing) => thing.id === value) === true ? (value as string) : null;
}

/** A row's fills as the state writes them, in the order of its slots. */
const rowJson = (filled: ReadonlyMap<number, number>): Slots =>
  Object.fromEntries(
    [...filled].sort(([a], [b]) => a - b).map(([slot, line]) => [String(slot + 1), linePart(line)]),
  );

/** A state of the scene, a member for each row of slots it lays and for its box. */
function stateOf(
  scene: Scene,
  read: ReadonlyMap<number, number>,
  written: ReadonlyMap<number, number>,
  chosen: string | null,
): State {
  return {
    ...(scene.read ? { read: rowJson(read) } : {}),
    ...(scene.write ? { written: rowJson(written) } : {}),
    ...(scene.box === null ? {} : { chosen }),
  };
}

function fill(scene: Scene, state: State, value: unknown): Played<State> {
  if (
    !isObject(value) ||
    Object.keys(value).length !== 2 ||
    typeof value.at !== "string" ||
    typeof value.line !== "string"
  ) {
    return refuse("not-a-move");
  }
  const row = slotsOf(scene, "read").includes(value.at) ? "read" : "written";
  const slot = slotsOf(scene, row).indexOf(value.at);
  if (slot < 0) return refuse("no-slot");
  const line = linesOf(scene).indexOf(value.line);
  if (line < 0) return refuse("no-line");
  const rows = { read: filledOf(scene, state, "read"), written: filledOf(scene, state, "written") };
  const changed = new Map(rows[row]).set(slot, line);
  const read = row === "read" ? changed : rows.read;
  const written = row === "written" ? changed : rows.written;
  return { ok: true, state: stateOf(scene, read, written, chosenOf(scene, state)) };
}

function choose(scene: Scene, state: State, value: unknown): Played<State> {
  if (typeof value !== "string") return refuse("not-a-move");
  if (scene.box?.some((thing) => thing.id === value) !== true) return refuse("no-thing");
  const chosen = chosenOf(scene, state) === value ? null : value;
  const read = filledOf(scene, state, "read");
  return { ok: true, state: stateOf(scene, read, filledOf(scene, state, "written"), chosen) };
}

function play(scene: Scene, state: State, played: Move): Played<State> {
  const m: unknown = played;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  if (Object.hasOwn(m, "fill")) return fill(scene, state, m.fill);
  if (Object.hasOwn(m, "choose")) return choose(scene, state, m.choose);
  return refuse("not-a-move");
}

/** Whether a row of slots holds each its line, in the order of the slots. */
const holds = (filled: ReadonlyMap<number, number>, lines: readonly number[]): boolean =>
  lines.every((line, slot) => filled.get(slot) === line);

/** Whether a state meets the scene's goal; never for a scene with none. */
function meets(scene: Scene, state: State): boolean {
  const goal = scene.goal;
  // A count is written on the sheet and read by the task's check: no state of the widget holds it.
  if (goal === null || goal.asks === "length") return false;
  if ("thing" in goal) return chosenOf(scene, state) === goal.thing;
  return holds(filledOf(scene, state, goal.asks === "read" ? "read" : "written"), goal.lines);
}

/**
 * The kind cipher with its limits of states and of work. It refuses what is no move, not-a-move;
 * a fill of a slot the scene does not lay, no-slot, or of a line the key lacks, no-line; and the
 * choice of a thing the box lacks, or on a scene with no box, no-thing.
 */
export function cipherKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read: (input: unknown): Read<Scene> => readScene(input),

    start: (scene: Scene): State => stateOf(scene, new Map(), new Map(), null),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play,

    // Each slot filled with the one line its code or letter is, where it holds another or none, in
    // the order of the slots, then the choice of each thing of the box: every line in every slot
    // would make the lines and one more to the power of the slots, past the limits on a note and a
    // word of four. A goal's key is read off the scene by the core of constraints, so the graph
    // serves a hint towards the slots and the box.
    moves(scene: Scene, state: State): readonly Move[] {
      const fills = (row: "read" | "written", lines: readonly (readonly number[])[]): Move[] => {
        const filled = filledOf(scene, state, row);
        return slotsOf(scene, row).flatMap((at, slot): Move[] => {
          const [line, other] = lines[slot] ?? [];
          if (line === undefined || other !== undefined || filled.get(slot) === line) return [];
          return [{ fill: { at, line: linePart(line) } }];
        });
      };
      return [
        ...fills(
          "read",
          (scene.note ?? []).map((code) => linesOfCode(scene.key, code)),
        ),
        ...fills(
          "written",
          (scene.word ?? []).map((letter) => linesOfLetter(scene.key, letter)),
        ),
        ...(scene.box ?? []).map((thing): Move => ({ choose: thing.id })),
      ];
    },

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets,

    asks: (scene: Scene): Ask<State> => {
      const goal = scene.goal;
      if (goal === null) return { key: "fewest" };
      if ("thing" in goal) {
        return { key: "parts", parts: [thingPart(goal.thing)], witness: goal.witness };
      }
      if (goal.asks === "length") return { key: "value", value: goal.count, witness: goal.witness };
      return { key: "values", values: goal.lines.map((line) => line + 1), witness: goal.witness };
    },
  };
}
