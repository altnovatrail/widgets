// The kind cells, assembled from a registry of operations and goals: a scene is a sheet, the
// operations it allows with their parameters, at most one goal, and a task's options, each the
// scene with operations of its own, or a picture, the sheet it shows; and how the sheet is seen,
// where it is seen flat. A move names one operation, which plays it by its own rules,
// or taps an option; the kind only reads the sheet and the options and dispatches.
import { array, isObject, map, object, pointer, string } from "../../cores/json.js";
import { canonicalKey } from "../../cores/key.js";
import type { Ask, Json, Kind, Played, Read, SceneError } from "../../cores/kind.js";
import {
  checkRegistry,
  dispatch,
  inRegistryOrder,
  readGoal,
  readPart,
  takeName,
} from "../../cores/registry.js";
import { maxIdLength } from "../line/things.js";
import type { Beside, Goal, Operation, Registry, ShownOption } from "./operation.js";
import {
  chosenOption,
  isOptionId,
  maxOptions,
  minOptions,
  OPTION,
  OPTIONS_TAP,
  type Options,
  optionMoves,
  optionPart,
  playOption,
} from "./options.js";
import { marksJson, readSheet, type Sheet, type State } from "./sheet.js";
import type { StripOptions } from "./strip.js";

/**
 * How a scene's sheet is seen where the scene says: flat, from straight above and still, its cells
 * square, as a lesson's panel lays it under the learner's marks. A scene that names none lies on
 * the table. No rule of an operation and no goal reads it; the kind only refuses beside it an
 * operation the flat panel does not lay.
 */
export const views = ["flat"] as const;
export type View = (typeof views)[number];

/**
 * The member of a scene seen flat by which its pieces — the figures of its polyomino, or of its
 * options — lie in one line under the sheet, true its one value: a board and its set that a phone
 * then holds in sight together, the pieces smaller than the board where they have to be. No rule
 * of an operation and no goal reads it.
 */
export const PIECES_LINE = "pieces_line";

export interface Scene {
  readonly sheet: Sheet;
  /** How the sheet is seen, where the scene says. */
  readonly view?: View;
  /** Whether its pieces lie in one line under the sheet, as the scene says. */
  readonly piecesLine?: true;
  /** The operations the scene allows, with their parameters, in the registry's order. */
  readonly operations: readonly { readonly op: Operation; readonly options: unknown }[];
  /** The goal, read with the operations of the option that leads to it where the scene has options. */
  readonly goal: { readonly goal: Goal; readonly options: unknown } | null;
  /** The task's options, where the scene has them. */
  readonly options?: Options;
}

/** The ID of the option a goal as read names, or undefined where it names none. */
const namedOption = (goal: NonNullable<Scene["goal"]>): string | undefined =>
  goal.goal.names?.(goal.options);

/** Whether a goal as read is met by the state alone, beside a task's options too. */
const standsAlone = ({ goal, options }: NonNullable<Scene["goal"]>): boolean =>
  goal.stands?.(options) === true;

/** Why a goal that reads pictures cannot compare an option's sheet, where it cannot. */
function refusedSheet(
  sheet: Sheet,
  goal: NonNullable<Scene["goal"]>,
  shown: Sheet | undefined,
): { readonly refused: string } | undefined {
  const seen = shown === undefined ? undefined : goal.goal.fitsSheet?.(sheet, goal.options, shown);
  return seen !== undefined && "refused" in seen ? seen : undefined;
}

/** Whether a goal that reads pictures, as read, fits an option's sheet. */
function showsAs(
  sheet: Sheet | undefined,
  goal: NonNullable<Scene["goal"]>,
  shown: Sheet | undefined,
): boolean {
  const seen =
    sheet === undefined || shown === undefined
      ? undefined
      : goal.goal.fitsSheet?.(sheet, goal.options, shown);
  return seen !== undefined && "fits" in seen && seen.fits;
}

/** The operations a map of a scene names, read: see readOperations. */
interface ReadOps {
  readonly chosen: ReadonlyMap<string, unknown>;
  readonly allows: ReadonlyMap<string, unknown>;
  /** The operations of the kind the map names. */
  readonly named: ReadonlySet<string>;
}

/**
 * An option as read: its ID, where it stands in the scene, the operations its scene allows, the
 * sheet it shows where it gives one, and whether it read with no error.
 */
interface ReadOption {
  readonly id: string;
  readonly at: string;
  readonly allows: ReadonlyMap<string, unknown>;
  /** The operations the option itself sets, those that read, with their parameters. */
  readonly own: ReadonlyMap<string, unknown>;
  /** Whether the option sets operations, read or not. */
  readonly sets: boolean;
  /** Whether the option gives a sheet, read or not. */
  readonly shows: boolean;
  readonly sheet?: Sheet;
  readonly ok: boolean;
}

/** A move: one member, named by its operation, holding what the operation's move holds. */
export type Move = { readonly [operation: string]: Json };

/**
 * The state a scene's graph holds in place of a state: the same with the member of each operation
 * whose move is a showing made a move, always or by the scene's parameters, set back as the scene
 * starts it, since the search tries no such move and no goal reads the member; the state itself
 * where it holds no showing.
 */
export function graphState(scene: Scene, state: State): State {
  let plain: { [member: string]: Json } | undefined;
  for (const { op, options } of scene.operations) {
    const member = op.schema.state?.member;
    const shown = op.showing === true || op.shows?.(options) === true;
    if (!shown || member === undefined || op.start === undefined) continue;
    const held = state[member];
    const start = op.start(scene.sheet, options);
    if (held === undefined || canonicalKey(held) === canonicalKey(start)) continue;
    plain ??= { ...state };
    plain[member] = start;
  }
  return plain ?? state;
}

/**
 * Throws where the registry could not make a kind: a name given twice, a state member shared, an
 * operation named as the tap on an option, or an operation apart from itself or from one the
 * registry lacks, with no why, or a pair named apart twice, from either side, or an operation that
 * needs itself or one the registry lacks, or says no why, or a showing that keeps no member of the
 * state.
 */
function check(registry: Registry): void {
  checkRegistry("cells", registry.version, [...registry.operations, ...registry.goals]);
  // A tap on an option is a move and a member of the state of the kind's own.
  const members = new Set(["marks", OPTION]);
  const pairs = new Set<string>();
  for (const op of registry.operations) {
    if (op.name === OPTION) {
      throw new Error(`an operation's name is not ${OPTION}: the tap on an option has it`);
    }
    const state = op.schema.state;
    if ((state === undefined) !== (op.start === undefined)) {
      throw new Error(
        `the operation ${op.name} keeps a member of the state and starts it, or neither`,
      );
    }
    if ((state?.beside === undefined) !== (op.startBeside === undefined)) {
      throw new Error(
        `the operation ${op.name} keeps a second member of the state and starts it, or neither`,
      );
    }
    if ((state?.more === undefined) !== (op.startMore === undefined)) {
      throw new Error(
        `the operation ${op.name} keeps more members of the state and starts them, or neither`,
      );
    }
    if ((op.showing === true || op.shows !== undefined) && state === undefined) {
      throw new Error(`the operation ${op.name} is a showing and keeps no member of the state`);
    }
    for (const member of [
      state?.member,
      state?.beside?.member,
      ...(state?.more ?? []).map((more) => more.member),
    ]) {
      if (member !== undefined) {
        takeName(members, member, "a member of the state");
      }
    }
    for (const other of op.apart ?? []) {
      const pair = [op.name, other.name]
        .sort((a, b) => Number(a > b) - Number(a < b))
        .join(" and ");
      if (other.name === op.name) {
        throw new Error(`the operation ${op.name} names itself apart`);
      }
      if (!registry.operations.some((o) => o.name === other.name)) {
        throw new Error(
          `the operation ${op.name} is apart from ${other.name}, which the kind lacks`,
        );
      }
      if (other.why === "") {
        throw new Error(`the operation ${op.name} says no why it is apart from ${other.name}`);
      }
      if (pairs.has(pair)) {
        throw new Error(`the operations ${pair} are named apart twice`);
      }
      pairs.add(pair);
    }
    for (const other of op.flatApart ?? []) {
      if (other.name === op.name || !registry.operations.some((o) => o.name === other.name)) {
        throw new Error(
          `the operation ${op.name} is apart on the flat panel from ${other.name}, no other of the kind`,
        );
      }
    }
    for (const other of op.needs ?? []) {
      if (other.name === op.name || !registry.operations.some((o) => o.name === other.name)) {
        throw new Error(`the operation ${op.name} needs ${other.name}, no other of the kind`);
      }
      if (other.why === "") {
        throw new Error(`the operation ${op.name} says no why it needs ${other.name}`);
      }
    }
  }
}

/**
 * The kind cells with the operations and goals of the registry and the given limits of states and
 * of work, none of work where none is given.
 * Throws where the registry repeats a name or a member of the state, or names operations apart
 * that it cannot: itself, one it lacks, with no why, or a pair twice; or an operation that needs
 * one so.
 */
export function cellsKind(
  registry: Registry,
  limit: number,
  workLimit: number = Number.MAX_SAFE_INTEGER,
): Kind<Scene, State, Move> {
  check(registry);
  const operations = new Map(registry.operations.map((op) => [op.name, op]));
  const goals = new Map(registry.goals.map((goal) => [goal.name, goal]));

  /**
   * The operations a map names, with their parameters read where they read: `chosen`, those that
   * read; `allows`, every one the kind has, those whose parameters fail too, so that a goal which
   * needs one of them adds no second error to the operation's own. Where the operations are no map,
   * which ones the scene meant is unknown: the goal reads them as all the kind's, and the map's own
   * error stands alone. `besides` names the operations an option's stand beside, which a pair
   * apart reads too. On a scene seen flat, an operation the flat panel does not lay is refused.
   */
  const readOperations = (
    value: unknown,
    path: string,
    sheet: Sheet | undefined,
    errors: SceneError[],
    flat: boolean,
    besides: ReadonlySet<string> = new Set(),
  ): ReadOps => {
    const chosen = new Map<string, unknown>();
    const allowed = map(value, path, errors);
    const allows = new Map<string, unknown>(
      allowed === undefined ? [...operations.keys()].map((named) => [named, undefined]) : [],
    );
    // The operations an option stands beside, but those it sets in their place.
    const outer = [...besides].filter((name) => !Object.hasOwn(allowed ?? {}, name));
    const names = new Set([...outer, ...Object.keys(allowed ?? {})]);
    // A cell's tap is a move of the scene's own operations alone: an option's are never played.
    const tapped = flat && path === "/operations";
    for (const [named, item] of Object.entries(allowed ?? {})) {
      const at = pointer(path, named);
      const op = operations.get(named);
      if (op === undefined) {
        errors.push({ path: at, message: "no operation of the kind has this name" });
        continue;
      }
      allows.set(named, undefined);
      if (flat && op.flat !== true) {
        errors.push({
          path: at,
          message: `the scene is seen flat, and the flat panel lays no operation ${named}`,
        });
      }
      for (const other of tapped ? (op.flatApart ?? []).filter((o) => names.has(o.name)) : []) {
        errors.push({
          path: at,
          message: `the scene is seen flat and allows ${other.name} beside ${named}: ${other.why}`,
        });
      }
      const apart = [
        ...(op.apart ?? []).filter((other) => names.has(other.name)),
        ...outer.flatMap((name) =>
          (operations.get(name)?.apart ?? [])
            .filter((other) => other.name === named)
            .map((other) => ({ name, why: other.why })),
        ),
      ];
      for (const other of apart) {
        errors.push({
          path: at,
          message: `the scene allows ${other.name} beside ${named}: ${other.why}`,
        });
      }
      for (const other of (op.needs ?? []).filter((needed) => !names.has(needed.name))) {
        errors.push({
          path: at,
          message: `the scene allows ${named} without ${other.name}: ${other.why}`,
        });
      }
      if (sheet !== undefined) {
        const read = readPart((v, p, e) => op.read(v, sheet, p, e), item, at, errors);
        if (read !== undefined) {
          chosen.set(named, read.options);
          allows.set(named, read.options);
        }
      }
    }
    return {
      chosen,
      allows,
      named: new Set(Object.keys(allowed ?? {}).filter((n) => operations.has(n))),
    };
  };

  /** The sheet an option shows, of the scene's sheet's size, or undefined with its errors. */
  const readShown = (
    value: unknown,
    at: string,
    sheet: Sheet | undefined,
    errors: SceneError[],
  ): Sheet | undefined => {
    const path = pointer(at, "sheet");
    const shown = readSheet(value, path, errors);
    if (shown === undefined || sheet === undefined) return undefined;
    if (shown.rows !== sheet.rows || shown.cols !== sheet.cols) {
      errors.push({
        path,
        message: `a sheet of ${shown.rows} × ${shown.cols}: an option shows the scene's sheet, of ${sheet.rows} × ${sheet.cols}`,
      });
      return undefined;
    }
    return shown;
  };

  /**
   * The scene's options, each by its ID with the operations its scene allows — the scene's, the
   * option's in place of those of the same name — and the sheet it shows, of the scene's size, or
   * undefined where they are no list. An option sets operations, shows a sheet, or both.
   */
  const readOptions = (
    value: unknown,
    sheet: Sheet | undefined,
    own: ReadOps,
    errors: SceneError[],
    flat: boolean,
  ): ReadOption[] | undefined => {
    const list = array(value, "/options", errors, minOptions, maxOptions);
    if (list === undefined) return undefined;
    const besides = own.named;
    const read: ReadOption[] = [];
    list.forEach((item, i) => {
      const at = pointer("/options", i);
      const before = errors.length;
      const o = object(item, at, errors, ["id"], ["operations", "sheet"]);
      if (o === undefined) {
        read.push({
          id: "",
          at,
          allows: own.allows,
          own: new Map(),
          sets: false,
          shows: false,
          ok: false,
        });
        return;
      }
      if (o.operations === undefined && o.sheet === undefined) {
        errors.push({ path: at, message: "an option sets operations, shows a sheet, or both" });
      }
      const id = typeof o.id === "string" && isOptionId(o.id) ? o.id : undefined;
      if (id === undefined) {
        errors.push({
          path: pointer(at, "id"),
          message: `an ID in kebab-case, at most ${maxIdLength} characters`,
        });
      } else if (read.some((option) => option.id === id)) {
        errors.push({ path: pointer(at, "id"), message: "an option named twice" });
      }
      const ops =
        o.operations === undefined
          ? undefined
          : readOperations(o.operations, pointer(at, "operations"), sheet, errors, flat, besides);
      // An operation that reads the whole scene is a move of the scene: an option's are shown,
      // never played, so one among them could never be played.
      for (const named of ops?.named ?? []) {
        if (operations.get(named)?.bind !== undefined) {
          errors.push({
            path: pointer(pointer(at, "operations"), named),
            message: `the operation ${named} is the scene's own to allow, never an option's: an option's operations are never played`,
          });
        }
      }
      // A frame's runs are laid under the scene's own strip alone: an option's strip is drawn
      // in a row of options, which lays none, so its runs would be parts no step could find.
      const stripped = ops?.chosen.get("strip") as StripOptions | undefined;
      if (stripped?.runs === true) {
        errors.push({
          path: pointer(pointer(pointer(at, "operations"), "strip"), "runs"),
          message: "runs under the scene's own strip alone, never an option's",
        });
      }
      // The panel lays one figure for the options' strips of one cell, so it faces one way there.
      const other = read
        .map((option) => option.own.get("strip") as StripOptions | undefined)
        .find((strip) => strip?.from === stripped?.from);
      if (stripped !== undefined && other !== undefined) {
        const [mine, theirs] = [stripped.faces?.[0], other.faces?.[0]];
        if (mine !== theirs) {
          errors.push({
            path: pointer(pointer(pointer(at, "operations"), "strip"), "faces"),
            message: `a strip from the cell another option's starts on, its figure facing ${mine ?? "no way"} and the other's ${theirs ?? "no way"}: one figure stands there`,
          });
        }
      }
      const allows = new Map([...own.allows, ...(ops?.allows ?? [])]);
      const shown = o.sheet === undefined ? undefined : readShown(o.sheet, at, sheet, errors);
      // A picture's shapes in squares are what clear cards show: no other goal reads them.
      if (shown?.signs !== undefined && !allows.has("overlay")) {
        errors.push({
          path: pointer(pointer(at, "sheet"), "signs"),
          message: "shapes in squares, which only clear cards and their pictures show",
        });
      }
      read.push({
        id: id ?? "",
        at,
        allows,
        own: ops?.chosen ?? new Map(),
        sets: o.operations !== undefined,
        shows: o.sheet !== undefined,
        ...(shown === undefined ? {} : { sheet: shown }),
        ok: errors.length === before,
      });
    });
    return read;
  };

  /**
   * The goal and the option that leads to it: the goal read with each option's operations, an
   * error every option shares named once and another named with its option, and exactly one
   * option that fits the goal, told off the scene.
   */
  const answer = (
    goalValue: unknown,
    read: readonly ReadOption[],
    readWith: (
      allows: ReadonlyMap<string, unknown>,
      errors: SceneError[],
      shown?: ShownOption,
    ) => Scene["goal"],
    sheet: Sheet | undefined,
    errors: SceneError[],
  ): { goal: Scene["goal"]; options?: Options } => {
    const ids = read.map((option) => option.id);
    const sets = new Map(read.map((option) => [option.id, option.own] as const));
    const sheets = new Map(
      read.flatMap((option) =>
        option.sheet === undefined ? [] : [[option.id, option.sheet] as const],
      ),
    );
    const shown = sheets.size === 0 ? {} : { sheets };
    if (goalValue === undefined) return { goal: null, options: { ids, sets, ...shown } };
    const named = isObject(goalValue) ? Object.keys(goalValue) : [];
    const found = named.length === 1 ? goals.get(named[0] as string) : undefined;
    if (
      found !== undefined &&
      found.fits === undefined &&
      found.fitsSheet === undefined &&
      found.fitsAmong === undefined &&
      found.names === undefined
    ) {
      errors.push({
        path: pointer("/goal", found.name),
        message:
          "a goal that tells no option apart: beside options, a goal tells off the scene whether an option leads to it",
      });
      return { goal: null };
    }
    // A goal tells options apart by the sheets they show, or by their operations, never both.
    const bySheet = found?.fitsSheet !== undefined;
    const mismatched: SceneError[] = [];
    for (const option of found === undefined ? [] : read.filter((o) => o.ok)) {
      if (bySheet && !option.shows) {
        mismatched.push({
          path: option.at,
          message: `the goal ${found?.name} tells an option by the sheet it shows, and this one shows none`,
        });
      } else if (bySheet && option.sets) {
        mismatched.push({
          path: pointer(option.at, "operations"),
          message: `the goal ${found?.name} tells an option by the sheet it shows, and plays none of its operations`,
        });
      } else if (!bySheet && option.shows) {
        mismatched.push({
          path: pointer(option.at, "sheet"),
          message: `the goal ${found?.name} tells an option by its operations and reads no sheet it shows`,
        });
      }
    }
    if (mismatched.length > 0) {
      errors.push(...mismatched);
      // The goal's own errors still show, read with the first option's operations.
      readWith(read[0]?.allows ?? new Map(), errors);
      return { goal: null };
    }
    // An option that does not read has its own errors alone, as an operation does.
    const each = read
      .filter((option) => option.ok)
      .map((option) => {
        const errs: SceneError[] = [];
        return {
          id: option.id,
          at: option.at,
          goal: readWith(
            option.allows,
            errs,
            option.sheet === undefined ? undefined : { id: option.id, sheet: option.sheet },
          ),
          errs,
          shown: option.sheet,
        };
      });
    const text = (e: SceneError) => `${e.path} ${e.message}`;
    // An error is every option's only where every option reads and gives it.
    const everyOne = each.length === read.length;
    const shared = new Set(
      (each[0]?.errs ?? [])
        .map(text)
        .filter((t) => everyOne && each.every((option) => option.errs.some((e) => text(e) === t))),
    );
    for (const e of each[0]?.errs ?? []) if (shared.has(text(e))) errors.push(e);
    for (const option of each) {
      for (const e of option.errs) {
        if (!shared.has(text(e))) {
          errors.push({ path: e.path, message: `with the option ${option.id}, ${e.message}` });
        }
      }
    }
    // A goal the state alone meets tells no option from another: the options have no answer.
    const own = each[0]?.goal ?? null;
    if (own !== null && standsAlone(own)) {
      return { goal: own, options: { ids, sets, ...shown } };
    }
    // A goal that tells the options together is asked once, where every option reads.
    const readings = each.map((option) => option.goal);
    const among =
      sheet === undefined || !everyOne || readings.some((goal) => goal === null)
        ? undefined
        : found?.fitsAmong?.(
            sheet,
            readings.map((goal) => goal?.options),
            ids,
          );
    const told = each.flatMap(({ id, at, goal, shown }, i) => {
      const fits =
        sheet === undefined || goal === null
          ? undefined
          : namedOption(goal) !== undefined
            ? // A goal that names an option still refuses a picture it cannot compare.
              (refusedSheet(sheet, goal, shown) ?? { fits: namedOption(goal) === id, witness: {} })
            : among !== undefined
              ? among[i]
              : shown === undefined
                ? goal.goal.fits?.(sheet, goal.options)
                : goal.goal.fitsSheet?.(sheet, goal.options, shown);
      if (fits !== undefined && "refused" in fits) {
        errors.push({
          path: among === undefined ? pointer(at, "sheet") : at,
          message: fits.refused,
        });
        return [];
      }
      return goal === null || fits === undefined ? [] : [{ id, goal, ...fits }];
    });
    if (told.length < read.length) return { goal: null };
    // A goal that names an option whose picture another option shows too has no one answer.
    const [byName] = told.filter((option) => option.fits);
    const fitting =
      byName !== undefined && namedOption(byName.goal) !== undefined
        ? told.filter((option) => option.fits || showsAs(sheet, byName.goal, sheets.get(option.id)))
        : told.filter((option) => option.fits);
    const [first] = fitting;
    const naming = told[0]?.goal;
    if (first === undefined && naming !== undefined && namedOption(naming) !== undefined) {
      errors.push({
        path: pointer(pointer("/goal", naming.goal.name), "option"),
        message: "no option of the scene has this ID",
      });
      return { goal: null };
    }
    if (first === undefined || fitting.length > 1) {
      errors.push({
        path: "/options",
        message:
          first === undefined
            ? "no option leads to the goal, so the key would be none"
            : `the options ${fitting.map((option) => option.id).join(", ")} lead to the goal: the key is one option`,
      });
      return { goal: null };
    }
    return {
      goal: first.goal,
      options: {
        ids,
        sets,
        ...shown,
        answer: {
          id: first.id,
          witness: {
            options: told.map(({ id, fits, witness }) => ({ option: id, fits, ...witness })),
          },
        },
      },
    };
  };

  return {
    limit,
    workLimit,
    read(input: unknown): Read<Scene> {
      const errors: SceneError[] = [];
      const o = object(
        input,
        "",
        errors,
        ["sheet", "operations"],
        ["goal", "options", "view", OPTIONS_TAP, PIECES_LINE],
      );
      if (o === undefined) {
        return { ok: false, errors };
      }
      const view =
        o.view === undefined
          ? undefined
          : (string(o.view, "/view", errors, views, `"flat", the one view a scene names`) as
              | View
              | undefined);
      // A view that does not read has its own error alone.
      const flat = view !== undefined;
      const sheet = readSheet(o.sheet, "/sheet", errors);
      // Holes punched are a picture's: the scene's own paper is punched by its operation.
      if (isObject(o.sheet) && Object.hasOwn(o.sheet, "punches")) {
        errors.push({
          path: "/sheet/punches",
          message: "holes punched, which only an option's picture shows: paper punches the scene's",
        });
      }
      const own = readOperations(o.operations, "/operations", sheet, errors, flat);
      // A shape in a square is a clear card's: no other operation reads it.
      if (
        sheet?.signs !== undefined &&
        !(isObject(o.operations) && Object.hasOwn(o.operations, "overlay"))
      ) {
        errors.push({
          path: "/sheet/signs",
          message: "shapes in squares, which only clear cards and their pictures show",
        });
      }
      const readGoalWith = (
        allows: ReadonlyMap<string, unknown>,
        errs: SceneError[],
        shown?: ShownOption,
      ) =>
        readGoal(
          o.goal,
          goals,
          errs,
          sheet === undefined
            ? undefined
            : (found: Goal, v, p, e) => found.read(v, sheet, p, e, allows, shown),
        );

      let goal: Scene["goal"] = null;
      let options: Options | undefined;
      let told: ReadOption[] | undefined;
      if (o.options === undefined) {
        goal = readGoalWith(own.allows, errors);
        if (goal?.goal.fitsAmong !== undefined) {
          errors.push({
            path: pointer("/goal", goal.goal.name),
            message:
              "the goal tells a task's options apart, one against the others, and the scene gives none",
          });
        }
        const alone = goal?.goal.alone?.(goal.options);
        if (goal != null && alone !== undefined) {
          errors.push({ path: pointer("/goal", goal.goal.name), message: alone });
        }
      } else {
        told = readOptions(o.options, sheet, own, errors, flat);
        if (told !== undefined) {
          ({ goal, options } = answer(o.goal, told, readGoalWith, sheet, errors));
        }
        // A goal that names an option is met by the scene's own state, which holds the scene's own
        // operations alone: read with them too, it refuses a scene that only its options let read.
        if (goal != null && namedOption(goal) !== undefined) {
          const ownErrors: SceneError[] = [];
          readGoalWith(own.allows, ownErrors);
          errors.push(
            ...ownErrors.filter(
              (e) => !errors.some((x) => x.path === e.path && x.message === e.message),
            ),
          );
        }
      }
      // Options that take no tap are pictures, which a finger may follow on the sheet.
      if (o[OPTIONS_TAP] !== undefined) {
        if (o[OPTIONS_TAP] !== false) {
          errors.push({
            path: `/${OPTIONS_TAP}`,
            message: "false, its one value: the options take no tap",
          });
        } else if (o.options === undefined) {
          errors.push({
            path: `/${OPTIONS_TAP}`,
            message: "options that take no tap, and the scene gives none",
          });
        } else if (options !== undefined) {
          options = { ...options, untapped: true };
        }
      }

      if (o[PIECES_LINE] !== undefined) {
        const path = `/${PIECES_LINE}`;
        // Where the operations or the options are no list, which pieces the scene meant is unknown.
        const pieces =
          own.allows.has("polyomino") ||
          (o.options !== undefined &&
            (told?.every(({ allows }) => allows.has("polyomino")) ?? true));
        if (o[PIECES_LINE] !== true) {
          errors.push({ path, message: "true, its one value: the pieces lie in one line" });
        } else if (o.view === undefined) {
          errors.push({
            path,
            message:
              "pieces in one line, which a scene seen flat lays, and the scene is on the table",
          });
        } else if (!pieces) {
          errors.push({
            path,
            message:
              "pieces in one line, and neither the scene nor each of its options allows a polyomino",
          });
        }
      }

      // An operation that reads more of the scene than its own parameters is bound by a scene that
      // has read whole, so its errors never stand beside those of what it reads.
      const chosen = new Map(own.chosen);
      if (errors.length === 0 && sheet !== undefined) {
        const beside: Beside = {
          sheet,
          ...(flat ? { flat } : {}),
          operations: own.chosen,
          ...(told === undefined
            ? {}
            : { options: told.map(({ id, own: sets }) => ({ id, operations: sets })) }),
        };
        for (const [named, read] of own.chosen) {
          const at = pointer("/operations", named);
          operations.get(named)?.checkBeside?.(read, beside, at, errors);
          const bound = operations.get(named)?.bind?.(read, beside, at, errors);
          if (bound !== undefined) chosen.set(named, bound);
        }
      }

      if (errors.length > 0 || sheet === undefined) {
        return { ok: false, errors };
      }
      return {
        ok: true,
        scene: {
          sheet,
          ...(view === undefined ? {} : { view }),
          ...(o[PIECES_LINE] === true ? { piecesLine: true as const } : {}),
          operations: inRegistryOrder(registry.operations, chosen),
          goal,
          ...(options === undefined ? {} : { options }),
        },
      };
    },

    start(scene: Scene): State {
      // The scene's own marks are copied: the states share their marks with one another alone.
      const marks = new Map([...scene.sheet.marks].map(([cell, mark]) => [cell, { ...mark }]));
      const state: Record<string, Json> = { marks: marksJson(scene.sheet, marks) };
      for (const { op, options } of scene.operations) {
        if (op.schema.state !== undefined && op.start !== undefined) {
          state[op.schema.state.member] = op.start(scene.sheet, options);
        }
        const beside = op.schema.state?.beside;
        const second = beside === undefined ? undefined : op.startBeside?.(scene.sheet, options);
        if (beside !== undefined && second !== undefined) {
          state[beside.member] = second;
        }
        Object.assign(state, op.startMore?.(scene.sheet, options));
      }
      if (scene.options !== undefined) state[OPTION] = null;
      return state;
    },

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play(scene: Scene, state: State, move: Move): Played<State> {
      if (isObject(move) && Object.keys(move).length === 1 && Object.hasOwn(move, OPTION)) {
        return scene.options === undefined
          ? { ok: false, reason: "op-not-in-scene" }
          : playOption(scene.options, state, move[OPTION] as Json);
      }
      return dispatch(scene.operations, operations, move, (op, options, held) =>
        op.play(scene.sheet, options, state, held),
      );
    },

    moves(scene: Scene, state: State): readonly Move[] {
      return [
        // A showing by the scene's parameters is none of the search's: its states are no states
        // of the graph, whatever the operation lists.
        ...scene.operations.flatMap(({ op, options }) =>
          op.shows?.(options) === true
            ? []
            : op.moves(scene.sheet, options, state).map((move): Move => ({ [op.name]: move })),
        ),
        ...(scene.options === undefined ? [] : optionMoves(scene.options)).map(
          (id): Move => ({ [OPTION]: id }),
        ),
      ];
    },

    leastMoves: (scene: Scene, state: State) =>
      scene.operations.reduce(
        (sum, { op, options }) => sum + (op.leastMoves?.(scene.sheet, options, state) ?? 0),
        0,
      ),

    implied: (scene: Scene, state: State) =>
      scene.operations.reduce(
        (sum, { op, options }) => sum + (op.implied?.(scene.sheet, options, state) ?? 0),
        0,
      ),

    graphState,

    hasGoal: (scene: Scene) => scene.goal !== null,

    // Beside options, a state meets the goal where the option that leads to it is chosen; a goal
    // that names an option is met by the state itself, as the option's operations leave the sheet,
    // and one of the state alone by it too.
    meets: (scene: Scene, state: State) =>
      scene.options === undefined ||
      (scene.goal != null && (namedOption(scene.goal) !== undefined || standsAlone(scene.goal)))
        ? (scene.goal?.goal.meets(scene.sheet, scene.goal.options, state) ?? false)
        : scene.options.answer !== undefined &&
          chosenOption(scene.options, state) === scene.options.answer.id,

    asks(scene: Scene): Ask<State> {
      const answered = scene.options?.answer;
      if (answered !== undefined) {
        return { key: "parts", parts: [optionPart(answered.id)], witness: answered.witness };
      }
      return scene.goal?.goal.asks?.(scene.sheet, scene.goal.options) ?? { key: "fewest" };
    },
  };
}
