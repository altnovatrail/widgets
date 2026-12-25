// Which figures of a task's set fill the cells: the one that fills a hole among the tiles of a path,
// the two that cover a board. The cells to fill are those that are no hole and carry no colour —
// the tiles a statement draws are paint, the board's outside holes —, and the answer is read off
// the scene as the scene is read: the one choice of the set's figures, each laid once, no more than
// the scene lets lie, that covers them exactly. The learner lays figures, and a state meets the
// goal where the figures laid cover those cells and no other, which only that choice does. A set of
// tangram pieces fills the quarters of cells so, by the same reading.
import { object } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { idPattern } from "../line/things.js";
import { LAY_ON } from "./lay.js";
import type { Goal, Schema } from "./operation.js";
import {
  bareCells,
  laidOf,
  maxSet,
  type PolyominoOptions,
  type SetFigure,
  type Square,
} from "./polyomino.js";
import { cellName, type Sheet, type State } from "./sheet.js";

/** The part of a figure of the set on the widget, which the key names. */
export const figurePart = (id: string): string => `figure-${id}`;

/**
 * The most places of the set's figures the reading tries before it refuses the scene, as the
 * search core stops a graph past the kind's limit of work: a task's set of five, one or two at a
 * time, tries each figure's forms at a cell or two, some hundreds at most, and a set of ten on an
 * open board would try millions as the scene is read, on the device too.
 */
export const fillTries = 10_000;

/** A figure of a set laid: its index in the set and the indices of the cells or quarters it covers. */
export interface Placed {
  readonly member: number;
  readonly units: readonly number[];
}

/** A figure of a set as the search for a cover takes it: its ID and every way it may lie. */
export interface Member<Form> {
  readonly id: string;
  readonly forms: readonly Form[];
}

/**
 * The covers of the units — cells, or quarters of cells — by a set's figures, each once, no more
 * than most of them: the first cover of each choice of figures, each its figures by their first
 * units, up to two choices, and whether the search stopped past the tries. The first unit left is
 * covered by a form of a figure not laid whose own first unit lies on it, so each cover is found
 * once; place lays a form so on units free, and size counts a form's units.
 */
export function covers<Form>(
  set: readonly Member<Form>[],
  units: ReadonlySet<number>,
  most: number,
  size: (form: Form) => number,
  place: (form: Form, at: number, free: (unit: number) => boolean) => number[] | undefined,
): { readonly found: readonly (readonly Placed[])[]; readonly past: boolean } {
  const found: Placed[][] = [];
  const choices: string[] = [];
  let tries = 0;
  const order = [...units].sort((a, b) => a - b);
  const covered = new Set<number>();
  const laid: Placed[] = [];
  const free = (unit: number): boolean => units.has(unit) && !covered.has(unit);
  const go = (next: number): boolean => {
    while (next < order.length && covered.has(order[next] as number)) next++;
    if (next === order.length) {
      const choice = ids(set, laid).join();
      if (!choices.includes(choice)) {
        choices.push(choice);
        found.push([...laid]);
      }
      return choices.length > 1;
    }
    // The figures still to lie, the largest of those not laid, cover no more units than they have.
    const room = set
      .filter((_, member) => laid.every((p) => p.member !== member))
      .map((figure) => size(figure.forms[0] as Form))
      .sort((a, b) => b - a)
      .slice(0, most - laid.length)
      .reduce((sum, n) => sum + n, 0);
    if (units.size - covered.size > room) return false;
    const at = order[next] as number;
    for (let member = 0; member < set.length; member++) {
      if (laid.some((p) => p.member === member)) continue;
      for (const form of (set[member] as Member<Form>).forms) {
        if (++tries > fillTries) return true;
        const placed = place(form, at, free);
        if (placed === undefined) continue;
        for (const unit of placed) covered.add(unit);
        laid.push({ member, units: placed });
        const done = go(next + 1);
        laid.pop();
        for (const unit of placed) covered.delete(unit);
        if (done) return true;
      }
    }
    return false;
  };
  go(0);
  return { found, past: tries > fillTries };
}

const ids = (set: readonly { readonly id: string }[], placed: readonly Placed[]): string[] =>
  placed
    .map((p) => (set[p.member] as { readonly id: string }).id)
    .sort((a, b) => Number(a > b) - Number(a < b));

/** The form of the key of a goal of a set's figures that fill: the parts of the figures. */
const figureKey: Schema = {
  description:
    'The parts of the figures of the set that fill the cells or the quarters of cells, "figure-<id>", each once.',
  type: "array",
  items: {
    description: 'A part of a figure of the set, "figure-<id>".',
    type: "string",
    pattern: `^figure-${idPattern.source.slice(1)}`,
  },
  minItems: 1,
  maxItems: maxSet,
  uniqueItems: true,
};

/** What a goal of a set's figures that fill reads of the scene, by the operation's parameters. */
export interface Fill<Options> {
  readonly operation?: Options;
  /** The units to fill, by index. */
  readonly units?: ReadonlySet<number>;
  /** The one choice of figures that fills them, as first found, by their first units. */
  readonly answer?: readonly Placed[];
}

/**
 * The operation of a set's figures as a goal of those that fill reads it: what it lays — cells or
 * quarters —, which of them are to fill, and how a form of a figure lies on them.
 */
export interface Filling<Options, Form> {
  readonly goal: string;
  readonly operation: string;
  /** The units it covers, as words say them: one, and many. */
  readonly unit: readonly [string, string];
  /** Which units are to fill, in words that follow "each that". */
  readonly fillable: string;
  /** Why no unit is to fill, in words. */
  readonly nothing: string;
  /**
   * An operation the scene may allow beside the figures', where there is one: a showing, which lays
   * nothing on the sheet and is no move the search tries, so the figures laid and the key are as
   * without it.
   */
  readonly beside?: string;
  /** The set of the operation's parameters; none where they give no set. */
  set(options: Options): readonly Member<Form>[] | undefined;
  pieces(options: Options): number;
  units(sheet: Sheet): Set<number>;
  size(form: Form): number;
  place(
    sheet: Sheet,
    form: Form,
    at: number,
    free: (unit: number) => boolean,
  ): number[] | undefined;
  /** The units the state's figures cover; undefined where its member is none the rules make. */
  covered(sheet: Sheet, options: Options, state: State): ReadonlySet<number> | undefined;
  name(sheet: Sheet, unit: number): string;
}

/** The goal of a set's figures that fill the units no hole and no colour holds. */
export function fillGoal<Options, Form>(filling: Filling<Options, Form>): Goal<Fill<Options>> {
  const { operation, unit } = filling;
  return {
    name: filling.goal,
    schema: {
      description: `The figures laid cover the ${unit[1]} to fill, each that ${filling.fillable}, and no other ${unit[0]}; the key is the parts of the figures, figure-<id>, read off the scene. The scene allows the operation ${operation} alone${filling.beside === undefined ? "" : `, but for ${filling.beside} beside it`}, with a set, and exactly one choice of its figures, each once and no more than its pieces, covers those ${unit[1]}.`,
      type: "object",
      unevaluatedProperties: false,
    },
    key: figureKey,
    read(value, sheet, path, errors, operations) {
      const before = errors.length;
      object(value, path, errors, []);
      operationErrors(filling, path, errors, operations);
      if (errors.length > before) return undefined;
      const options = operations.get(operation) as Options | undefined;
      // Where the figures' own parameters do not read, the scene is refused for them alone.
      if (options === undefined) return {};
      const units = filling.units(sheet);
      const answer = units.size === 0 ? filling.nothing : answerOf(filling, sheet, options, units);
      if (typeof answer === "string") {
        errors.push({ path, message: answer });
        return undefined;
      }
      return { operation: options, units, answer };
    },
    meets(sheet, goal, state) {
      const covered =
        goal.operation === undefined ? undefined : filling.covered(sheet, goal.operation, state);
      return (
        covered !== undefined &&
        goal.units !== undefined &&
        covered.size === goal.units.size &&
        [...goal.units].every((u) => covered.has(u))
      );
    },
    // A scene whose answer is not read is refused, so the core never asks it without one.
    asks(sheet, goal) {
      const set = (goal.operation === undefined ? undefined : filling.set(goal.operation)) ?? [];
      const answer = goal.answer ?? [];
      return {
        key: "parts",
        parts: ids(set, answer).map(figurePart),
        witness: {
          laid: answer.map(
            (p): Json => ({
              figure: (set[p.member] as Member<Form>).id,
              [unit[1]]: [...p.units].sort((a, b) => a - b).map((u) => filling.name(sheet, u)),
            }),
          ),
        },
      };
    },
  };
}

/** The errors of a scene whose operations give the goal no set of its own to fill with. */
function operationErrors<Options, Form>(
  filling: Filling<Options, Form>,
  path: string,
  errors: SceneError[],
  operations: ReadonlyMap<string, unknown>,
): void {
  const { operation, unit } = filling;
  if (!operations.has(operation)) {
    errors.push({
      path,
      message: `the scene allows no operation ${operation}, so no figure is laid`,
    });
  }
  const others = [...operations]
    .filter(([named]) => named !== operation && named !== filling.beside)
    .filter(([, read]) => read !== undefined)
    .map(([named]) => named);
  const options = operations.get(operation) as Options | undefined;
  if (options !== undefined && others.length > 0) {
    errors.push({
      path,
      message: `the scene allows ${others.join(", ")} beside ${operation}: the ${unit[1]} to fill are the scene's own, which the figures alone cover`,
    });
  }
  if (options !== undefined && filling.set(options) === undefined) {
    errors.push({
      path,
      message: `the operation ${operation} gives no set, so no figure is named in the answer`,
    });
  }
}

/** The one choice of the set's figures that fills the units, or why there is none to name. */
function answerOf<Options, Form>(
  filling: Filling<Options, Form>,
  sheet: Sheet,
  options: Options,
  units: ReadonlySet<number>,
): readonly Placed[] | string {
  const set = filling.set(options) as readonly Member<Form>[];
  const { found, past } = covers(set, units, filling.pieces(options), filling.size, (f, at, free) =>
    filling.place(sheet, f, at, free),
  );
  const [first] = found;
  const many = filling.unit[1];
  if (past) {
    return `the figures of the set are tried in more than ${fillTries} places, past what a scene is read in`;
  }
  if (first === undefined) {
    return `no choice of the set's figures, each once, covers the ${many} to fill, so the goal has no answer`;
  }
  if (found.length > 1) {
    return `two choices of the set's figures cover the ${many} to fill, ${found.map((cover) => ids(set, cover).join(" and ")).join(", then ")}: the answer is one choice`;
  }
  return first;
}

/** A form of a figure of cells laid with its first cell on a cell, on cells free; or undefined. */
export function placeCells(
  sheet: Sheet,
  form: readonly Square[],
  at: number,
  free: (cell: number) => boolean,
): number[] | undefined {
  const [r0, c0] = form[0] as Square;
  const top = Math.floor(at / sheet.cols) - r0;
  const left = (at % sheet.cols) - c0;
  const placed: number[] = [];
  for (const [r, c] of form) {
    if (top + r >= sheet.rows || left + c < 0 || left + c >= sheet.cols) return undefined;
    const cell = (top + r) * sheet.cols + left + c;
    if (!free(cell)) return undefined;
    placed.push(cell);
  }
  return placed;
}

export const polyominoFill = fillGoal<PolyominoOptions, readonly Square[]>({
  goal: "polyomino_fill",
  operation: "polyomino",
  unit: ["cell", "cells"],
  fillable: "is no hole and carries no colour, nor has a quarter coloured or cut out",
  nothing: "every cell is a hole or carries a colour, so there is no cell to fill",
  beside: LAY_ON,
  set: (options) => options.set as readonly SetFigure[] | undefined,
  pieces: (options) => options.pieces,
  units: bareCells,
  size: (form) => form.length,
  place: placeCells,
  covered: (sheet, options, state) => laidOf(sheet, options, state)?.covered,
  name: cellName,
});
