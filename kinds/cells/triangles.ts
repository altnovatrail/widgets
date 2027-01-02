// A triangle cut into small ones, on which diamonds of two neighbours are laid: how many fit at
// once? The learner paints the small triangles that stand on a side, or lays diamonds. A diamond
// covers one that stands on a side and one that hangs by it, so no more fit than the smaller colour
// has; the goal names that many only where a laying reaches it. A small triangle has the name of a
// cell: its row's letter from the top, and its number in the row from the left, the odd ones
// standing and the even ones hanging.
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { aloneApart, bindAlone, checkAloneSheet, kept, oneMember, refuse } from "./alone.js";
import {
  cellSchema,
  cellsSchema,
  isJson,
  onWay,
  type Right,
  rightJson,
  rightOf,
  type Way,
  wayOf,
} from "./boards.js";
import type { Goal, Operation } from "./operation.js";
import type { State } from "./sheet.js";

/** The name of the operation and of the member of the state it keeps. */
export const TRIANGLES = "triangles";

/** The fewest and the most small triangles along a side of the large one. */
export const minSide = 2;
export const maxSide = 5;

/**
 * The most hanging triangles still bare for the search to try every laying: each takes one of at
 * most three diamonds or none, 2,158 layings on a side of 4, and on a side of 5 more than the kind
 * holds, where the search goes one way alone.
 */
const everyLaying = { side: 4, bare: 5 } as const;

export const faces = ["up", "down"] as const;
/** Whether a small triangle stands on a side or hangs by it. */
export type Face = (typeof faces)[number];

/** How a tap paints: one small triangle, or every one that lies as it does. */
export const paints = ["one", "alike"] as const;

/** A diamond: two neighbours, in reading order. */
export type Diamond = readonly [string, string];

export interface TrianglesOptions {
  readonly side: number;
  /** How a tap paints, where the learner paints. */
  readonly paint?: (typeof paints)[number];
  /** Which small triangles are painted from the start, where the learner paints none. */
  readonly painted?: Face;
  /** Whether the learner lays diamonds. */
  readonly lay?: true;
  /** The diamonds that lie there from the start and stay, in reading order. */
  readonly laid: readonly Diamond[];
  /** Whether the panel counts each colour. */
  readonly count?: true;
}

/** A small triangle: its name, its row from 0, its place in the row from 1, and how it lies. */
export interface Small {
  readonly id: string;
  readonly row: number;
  readonly place: number;
  readonly face: Face;
}

const letters = "ABCDE";

/** The small triangles of a triangle of each side, in reading order. */
const smallBySide: readonly (readonly Small[])[] = Array.from({ length: maxSide + 1 }, (_, side) =>
  Array.from({ length: side }, (_r, row) =>
    Array.from(
      { length: 2 * row + 1 },
      (_p, i): Small => ({
        id: `${letters[row]}${i + 1}`,
        row,
        place: i + 1,
        face: i % 2 === 0 ? "up" : "down",
      }),
    ),
  ).flat(),
);

export const smallOf = (side: number): readonly Small[] => smallBySide[side] as readonly Small[];

export const namesFacing = (side: number, face: Face): readonly string[] =>
  smallOf(side)
    .filter((small) => small.face === face)
    .map(({ id }) => id);

/** The diamonds a hanging triangle makes: with the one above it, at its left and at its right. */
function diamondsOf({ row, place }: Small): readonly Diamond[] {
  const id = `${letters[row]}${place}`;
  return [
    [`${letters[row - 1]}${place - 1}`, id],
    [`${letters[row]}${place - 1}`, id],
    [id, `${letters[row]}${place + 1}`],
  ];
}

/** Every place a diamond may lie, by the hanging triangle it covers, in reading order. */
export const placesOf = (side: number): readonly (readonly Diamond[])[] =>
  smallOf(side)
    .filter(({ face }) => face === "down")
    .map(diamondsOf);

/** The part of the side two neighbours share, which a tap lays a diamond over. */
export const sidePart = ([a, b]: Diamond): string => `side-${a}-${b}`;

const before = (a: string, b: string): number => Number(a > b) - Number(a < b);
const inOrder = (diamonds: readonly Diamond[]): readonly Diamond[] =>
  [...diamonds].sort((a, b) => before(a[0], b[0]) || before(a[1], b[1]));

/** A diamond of a board of a side, its two triangles in either order, or undefined. */
function diamondIn(side: number, value: unknown): Diamond | undefined {
  if (!Array.isArray(value) || value.length !== 2) return undefined;
  const [a, b] = [...value].sort(before) as [unknown, unknown];
  return placesOf(side)
    .flat()
    .find((diamond) => diamond[0] === a && diamond[1] === b);
}

/** What a state shows: the triangles the learner painted and the diamonds they laid. */
export interface Triangles {
  readonly painted: readonly string[];
  readonly laid: readonly Diamond[];
}

const coveredBy = (diamonds: readonly Diamond[]): ReadonlySet<string> => new Set(diamonds.flat());

/** What a state shows, or undefined where its member is none of the scene's. */
export function trianglesOf(options: TrianglesOptions, state: State): Triangles | undefined {
  const o = object(state[TRIANGLES], "", [], ["painted", "laid"]);
  if (!Array.isArray(o?.painted) || !Array.isArray(o.laid)) return undefined;
  const given = o.painted as readonly unknown[];
  const painted = smallOf(options.side)
    .map(({ id }) => id)
    .filter((id) => given.includes(id));
  const laid = (o.laid as readonly unknown[]).flatMap((one) => {
    const diamond = diamondIn(options.side, one);
    return diamond === undefined ? [] : [diamond];
  });
  const all = [...options.laid, ...laid];
  const shown = { painted, laid: inOrder(laid) };
  const own = painted.length === 0 || options.paint !== undefined;
  const lays = laid.length === 0 || options.lay === true;
  const apart = coveredBy(all).size === 2 * all.length;
  const same = isJson(o, json(shown));
  return own && lays && apart && same ? shown : undefined;
}

const json = ({ painted, laid }: Triangles): { readonly [member: string]: Json } => ({
  painted: [...painted],
  laid: laid.map((diamond) => [...diamond]),
});

/** One small triangle painted or wiped, or with it every one that lies as it does. */
function paint(options: TrianglesOptions, state: State, now: Triangles, value: unknown) {
  const small = smallOf(options.side).find(({ id }) => id === value);
  if (small === undefined) return refuse("not-a-move");
  if (options.paint === undefined) return refuse("no-paint");
  const own = options.paint === "one" ? [small.id] : namesFacing(options.side, small.face);
  const wipes = now.painted.includes(small.id);
  const painted = smallOf(options.side)
    .map(({ id }) => id)
    .filter((id) => (own.includes(id) ? !wipes : now.painted.includes(id)));
  return kept(state, TRIANGLES, json({ ...now, painted }));
}

/** A diamond laid on two bare neighbours, or taken off. */
function lay(
  options: TrianglesOptions,
  state: State,
  now: Triangles,
  name: string,
  value: unknown,
): Played<State> {
  const diamond = diamondIn(options.side, value);
  if (diamond === undefined) return refuse("not-a-move");
  if (options.lay !== true) return refuse("no-diamonds");
  const same = (other: Diamond): boolean => sidePart(other) === sidePart(diamond);
  if (name === "lift") {
    if (options.laid.some(same)) return refuse("stays");
    return now.laid.some(same)
      ? kept(state, TRIANGLES, json({ ...now, laid: now.laid.filter((one) => !same(one)) }))
      : refuse("not-laid");
  }
  const covered = coveredBy([...options.laid, ...now.laid]);
  return diamond.some((id) => covered.has(id))
    ? refuse("covered")
    : kept(state, TRIANGLES, json({ ...now, laid: inOrder([...now.laid, diamond]) }));
}

/** The places of each hanging triangle that the diamonds there from the start leave free. */
function freePlaces({ side, laid }: TrianglesOptions): readonly (readonly Diamond[])[] {
  const covered = coveredBy(laid);
  return placesOf(side)
    .filter(([first]) => !covered.has((first as Diamond)[1]))
    .map((places) => places.filter((diamond) => !diamond.some((id) => covered.has(id))));
}

/** Every way to cover each of the hanging triangles left with a diamond of its own. */
function* layings(
  places: readonly (readonly Diamond[])[],
  laid: readonly Diamond[] = [],
): Generator<readonly Diamond[]> {
  const [next, ...rest] = places;
  if (next === undefined) {
    yield inOrder(laid);
    return;
  }
  for (const diamond of next) {
    if (!laid.flat().some((id) => diamond.includes(id))) yield* layings(rest, [...laid, diamond]);
  }
}

// The layings that cover every hanging triangle, worked out once for each scene's parameters.
const fullByOptions = new WeakMap<TrianglesOptions, Right<readonly Diamond[]>>();

/** The layings that reach the smaller colour, beside the diamonds there from the start. */
export function fullLayings(options: TrianglesOptions): Right<readonly Diamond[]> {
  let full = fullByOptions.get(options);
  if (full === undefined) {
    full = rightOf(layings(freePlaces(options)));
    fullByOptions.set(options, full);
  }
  return full;
}

/** Whether the search tries every laying, or goes the one way of the solver's own. */
const triesAll = (options: TrianglesOptions): boolean =>
  options.side <= everyLaying.side || freePlaces(options).length <= everyLaying.bare;

const wayByOptions = new WeakMap<TrianglesOptions, Way>();

/** The solver's own laying, diamond by diamond, where the board has too many to try each. */
function layingWay(options: TrianglesOptions): Way {
  let way = wayByOptions.get(options);
  if (way === undefined) {
    const [first] = fullLayings(options).found;
    way = wayOf(
      TRIANGLES,
      json({ painted: [], laid: [] }),
      (first ?? []).map((diamond) => ({ lay: [...diamond] })),
      (state, move) => playTriangles(options, state, move),
    );
    wayByOptions.set(options, way);
  }
  return way;
}

function playTriangles(options: TrianglesOptions, state: State, move: Json): Played<State> {
  const [name, value] = oneMember(move) ?? [];
  const now = trianglesOf(options, state);
  if (now === undefined) return refuse("no-triangles");
  if (name === "paint") return paint(options, state, now, value);
  if (name === "lay" || name === "lift") return lay(options, state, now, name, value);
  return refuse("not-a-move");
}

/**
 * The moves the search paints by: all of one face and then, one at a time, in reading order, so
 * that a board has as many states as small triangles and not every set of them.
 */
function paintMoves(options: TrianglesOptions, { painted }: Triangles): readonly Json[] {
  if (options.paint === "alike") return ["A1", "B2"].map((id) => ({ paint: id }));
  const next = (face: Face): readonly Json[] => {
    const names = namesFacing(options.side, face);
    const so = painted.every((id, i) => id === names[i]);
    return so && painted.length < names.length ? [{ paint: names[painted.length] as string }] : [];
  };
  return faces.flatMap(next);
}

/** The diamonds there from the start, each on two neighbours, none over another. */
function readLaid(
  value: unknown,
  side: number,
  path: string,
  errors: SceneError[],
): readonly Diamond[] {
  const laid: Diamond[] = [];
  const most = namesFacing(side, "down").length;
  array(value, path, errors, 1, most)?.forEach((one, i) => {
    const diamond = diamondIn(side, one);
    if (diamond === undefined) {
      errors.push({ path: pointer(path, i), message: "two small triangles that share a side" });
    } else if (diamond.some((id) => coveredBy(laid).has(id))) {
      errors.push({ path: pointer(path, i), message: "a small triangle under two diamonds" });
    } else laid.push(diamond);
  });
  return inOrder(laid);
}

/** The most small triangles a board has, and the most diamonds. */
const [mostSmall, mostDiamonds] = [maxSide * maxSide, (maxSide * (maxSide - 1)) / 2];

const diamondSchema = (description: string) =>
  cellsSchema(
    description,
    "A small triangle by its name, B2 the second of the second row.",
    [2, 2],
  );

export const triangles: Operation<TrianglesOptions> = {
  name: TRIANGLES,
  schema: {
    options: {
      description:
        "A triangle cut into small ones alike, painted or covered with diamonds of two neighbours: one of the two, never both, as a tap would be either. A small triangle is named as a cell, by its row's letter from the top and its number in the row from the left: B1 and B3 stand on a side, B2 hangs between them. The sheet is one cell with nothing on it.",
      type: "object",
      properties: {
        side: {
          description: "How many small triangles lie along a side.",
          type: "integer",
          minimum: minSide,
          maximum: maxSide,
        },
        paint: {
          description:
            "The learner paints: one, a tap paints or wipes one small triangle; alike, every one that lies as it does.",
          enum: [...paints],
        },
        painted: {
          description:
            "Which small triangles are painted from the start, where the learner paints none: up, those that stand on a side; down, those that hang.",
          enum: [...faces],
        },
        lay: { description: "The learner lays diamonds and takes them off.", const: true },
        laid: {
          description: "The diamonds that lie there from the start and stay; beside lay alone.",
          type: "array",
          items: diamondSchema("A diamond, by the two small triangles it covers."),
          minItems: 1,
          maxItems: mostDiamonds,
        },
        count: {
          description:
            "Whether the panel counts the painted small triangles and the bare ones, and those under the diamonds.",
          const: true,
        },
      },
      required: ["side"],
      dependentRequired: { laid: ["lay"] },
      not: {
        description: "Paint beside diamonds to lay, or beside colours given from the start.",
        properties: { paint: { description: "The learner paints." } },
        required: ["paint"],
        anyOf: [
          {
            description: "Diamonds to lay.",
            properties: { lay: { description: "The learner lays diamonds." } },
            required: ["lay"],
          },
          {
            description: "Colours given.",
            properties: { painted: { description: "The colour given." } },
            required: ["painted"],
          },
        ],
      },
      unevaluatedProperties: false,
    },
    move: {
      description:
        "One of three: a small triangle painted or wiped, with those alike where the scene paints so; a diamond laid on two neighbours; or one taken off.",
      type: "object",
      properties: {
        paint: cellSchema("The small triangle tapped."),
        lay: diamondSchema("The two neighbours a diamond is laid on, in either order."),
        lift: diamondSchema("The two a diamond is taken off, in either order."),
      },
      minProperties: 1,
      maxProperties: 1,
      unevaluatedProperties: false,
    },
    state: {
      member: TRIANGLES,
      schema: {
        description:
          "The small triangles the learner painted and the diamonds they laid, those of the scene left out.",
        type: "object",
        properties: {
          painted: cellsSchema(
            "The small triangles painted, in reading order.",
            "A small triangle.",
            [0, mostSmall],
          ),
          laid: {
            description: "The diamonds laid, in reading order.",
            type: "array",
            items: diamondSchema("The two small triangles it covers, in reading order."),
            maxItems: mostDiamonds,
          },
        },
        required: ["painted", "laid"],
        unevaluatedProperties: false,
      },
    },
  },

  flat: true,
  flatApart: aloneApart(TRIANGLES),

  read(value, sheet, path, errors) {
    const before = errors.length;
    const o = object(value, path, errors, ["side"], ["paint", "painted", "lay", "laid", "count"]);
    checkAloneSheet(sheet, path, errors);
    if (o === undefined) return undefined;
    const at = (name: string): string => pointer(path, name);
    const side = integer(o.side, at("side"), errors, minSide, maxSide);
    const one = <T extends string>(name: string, of: readonly T[]): T | undefined =>
      o[name] === undefined
        ? undefined
        : (string(o[name], at(name), errors, of, `one of ${of.join(", ")}`) as T | undefined);
    const [paint, painted] = [one("paint", paints), one("painted", faces)];
    for (const flag of ["lay", "count"]) {
      if (o[flag] !== undefined && o[flag] !== true) {
        errors.push({ path: at(flag), message: "true, or left out" });
      }
    }
    if (paint !== undefined && o.lay !== undefined) {
      errors.push({ path: at("lay"), message: "beside paint: a tap would paint and lay at once" });
    }
    if (paint !== undefined && painted !== undefined) {
      errors.push({ path: at("painted"), message: "beside paint, which leaves it to the learner" });
    }
    if (o.laid !== undefined && o.lay === undefined) {
      errors.push({ path: at("laid"), message: "without lay, which lays the others" });
    }
    if (side === undefined) return undefined;
    const laid = o.laid === undefined ? [] : readLaid(o.laid, side, at("laid"), errors);
    if (errors.length > before) return undefined;
    return {
      side,
      laid,
      ...(paint === undefined ? {} : { paint }),
      ...(painted === undefined ? {} : { painted }),
      ...(o.lay === true ? { lay: true } : {}),
      ...(o.count === true ? { count: true } : {}),
    };
  },

  bind: bindAlone,

  start: () => json({ painted: [], laid: [] }),

  play: (_sheet, options, state, move) => playTriangles(options, state, move),

  moves(_sheet, options, state): readonly Json[] {
    const now = trianglesOf(options, state);
    if (now === undefined) return [];
    if (options.paint !== undefined) return paintMoves(options, now);
    if (options.lay !== true) return [];
    if (!triesAll(options)) return onWay(layingWay(options), json(now));
    const covered = coveredBy(now.laid);
    return freePlaces(options)
      .flat()
      .filter((diamond) => !diamond.some((id) => covered.has(id)))
      .map((diamond) => ({ lay: [...diamond] }));
  },
};

const asked = ["up", "down", "most"] as const;

export interface TrianglesValueOptions {
  readonly triangles?: TrianglesOptions;
  readonly of: (typeof asked)[number];
}

/** How many small triangles stand on a side, or hang. */
export const facing = (side: number, face: Face): number => namesFacing(side, face).length;

/** How many small triangles of one colour there are, or how many diamonds fit at most. */
export const trianglesValue: Goal<TrianglesValueOptions> = {
  name: "triangles_value",
  schema: {
    description:
      "How many small triangles stand on a side, how many hang, or the most diamonds that lie at once, those of the scene among them: as many as hang, since each diamond covers one that hangs, and refused where no laying reaches so many. A state meets it that shows it: exactly those small triangles painted, or so many diamonds laid, whichever they are; the witness lists every such laying where a lesson's step may, 64 at most. Where the learner paints nothing, a colour is answered by its number alone. The scene allows the operation triangles.",
    type: "object",
    properties: {
      of: {
        description:
          "What is asked: up, how many stand on a side; down, how many hang; most, the most diamonds.",
        enum: [...asked],
      },
    },
    required: ["of"],
    unevaluatedProperties: false,
  },
  read(value, _sheet, path, errors, operations) {
    const before = errors.length;
    const o = object(value, path, errors, ["of"]);
    if (!operations.has(TRIANGLES)) {
      errors.push({ path, message: "the scene allows no operation triangles, so it has none" });
    }
    if (o === undefined) return undefined;
    const at = pointer(path, "of");
    const of = string(o.of, at, errors, asked, `one of ${asked.join(", ")}`);
    const options = operations.get(TRIANGLES) as TrianglesOptions | undefined;
    if (options !== undefined && of !== undefined) {
      if ((of === "most") !== (options.lay === true)) {
        errors.push({
          path: at,
          message: "most is asked where the learner lays diamonds, a colour where they lay none",
        });
      } else if (of === "most" && fullLayings(options).found.length === 0) {
        errors.push({
          path: at,
          message: `no laying reaches the ${facing(options.side, "down")} diamonds the colours allow`,
        });
      }
    }
    if (errors.length > before || of === undefined) return undefined;
    const read = { of: of as TrianglesValueOptions["of"] };
    return options === undefined ? read : { ...read, triangles: options };
  },
  meets(_sheet, { triangles: options, of }, state) {
    const shown = options === undefined ? undefined : trianglesOf(options, state);
    if (options === undefined || shown === undefined) return false;
    if (of === "most") {
      return options.laid.length + shown.laid.length === facing(options.side, "down");
    }
    return String(shown.painted) === String(namesFacing(options.side, of));
  },
  asks(_sheet, { triangles: options, of }) {
    const { side } = options as TrianglesOptions;
    const [up, down] = [facing(side, "up"), facing(side, "down")];
    const colours = { up, down };
    if (of !== "most") return { key: "value", value: colours[of], witness: colours };
    const full = fullLayings(options as TrianglesOptions);
    const laying = (one: readonly Diamond[]): Json => one.map((diamond) => [...diamond]);
    return {
      key: "value",
      value: down,
      witness: {
        ...colours,
        laying: laying(full.found[0] as readonly Diamond[]),
        ...rightJson(full, laying),
      },
    };
  },
};
