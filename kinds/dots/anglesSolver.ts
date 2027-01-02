// What the angles and the sides of a picture of points and lines come to, worked out from what the
// scene tells and never measured on the drawing. The unknowns are the directions of the lines and
// the lengths of the stretches between neighbouring points, and each thing told is an equation in
// them: an angle is the difference of two directions and a number of half turns, which the drawing
// gives only the count of; so that the angles of a triangle add up to a half turn, and those at two
// parallel lines are equal, needs no rule of its own. The two hang together by three: two equal
// sides of a triangle have equal angles across from them, and the other way round; and where the
// sides of a closed path run two ways only, or the three ways of a triangle of equal sides, those
// that run each way come back to where they began. They are taken until nothing new is told.
import {
  add,
  compare,
  divide,
  type Fraction,
  fraction,
  multiply,
  subtract,
} from "../../cores/arith.js";
import type { SceneError } from "../../cores/kind.js";
import {
  type Angles,
  type Corner,
  headingsOf,
  type Joined,
  type Ray,
  rayOf,
  regularDegrees,
  roundCorners,
  roundSides,
  stretchesOn,
  type Told,
  turnTo,
  type Worked,
} from "./angles.js";

const zero = fraction(0);
const one = fraction(1);

/** Numbers by their places: of the unknowns, or of the things told. No place holds a 0. */
type Row = ReadonlyMap<number, Fraction>;

/** So many of each unknown, or of each thing told, and a number beside. */
interface Form {
  readonly row: Row;
  readonly rest: Fraction;
  readonly told: Row;
}

const nothing: Form = { row: new Map(), rest: zero, told: new Map() };

function plusRow(a: Row, b: Row, times: Fraction): Row {
  const sum = new Map(a);
  for (const [at, by] of b) {
    const next = add(sum.get(at) ?? zero, multiply(by, times));
    if (next.num === 0) sum.delete(at);
    else sum.set(at, next);
  }
  return sum;
}

/** One form with so many of another added to it. */
const plus = (a: Form, b: Form, times: Fraction = one): Form => ({
  row: plusRow(a.row, b.row, times),
  rest: add(a.rest, multiply(b.rest, times)),
  told: plusRow(a.told, b.told, times),
});

const scaled = (a: Form, times: Fraction): Form => plus(nothing, a, times);
const minus = (a: Form, b: Form): Form => plus(a, b, fraction(-1));
const unknown = (at: number, by: Fraction = one): Form => ({
  ...nothing,
  row: new Map([[at, by]]),
});
const number = (value: number): Form => ({ ...nothing, rest: fraction(value) });

/**
 * Equations of the form that is 0, each solved for one unknown that no other holds. What is told is
 * carried along by its place beside its value, so that an answer says which numbers made it.
 */
class Equations {
  private readonly solved = new Map<number, Form>();
  /** The values of the things told, by their places. */
  private readonly values: readonly number[];

  constructor(values: readonly number[]) {
    this.values = values;
  }

  /** A form with every unknown the equations solve put in its place. */
  reduce(form: Form): Form {
    let reduced = form;
    for (const [at, by] of form.row) {
      const row = this.solved.get(at);
      if (row !== undefined) reduced = plus(reduced, row, subtract(zero, by));
    }
    return reduced;
  }

  /** What a form with no unknown left comes to. */
  value({ rest, told }: Form): Fraction {
    let sum = rest;
    for (const [at, by] of told) sum = add(sum, multiply(by, fraction(this.values[at] as number)));
    return sum;
  }

  /** The number a form comes to, or undefined where the equations do not settle it. */
  worked(form: Form): Worked | undefined {
    const reduced = this.reduce(form);
    if (reduced.row.size > 0) return undefined;
    const terms = [...reduced.told].sort(([a], [b]) => a - b);
    return {
      value: this.value(reduced),
      terms: terms.map(([at, by]) => ({ of: this.values[at] as number, by })),
      rest: reduced.rest,
    };
  }

  /** Whether a form is settled to be 0. */
  isZero(form: Form): boolean {
    const reduced = this.reduce(form);
    return reduced.row.size === 0 && this.value(reduced).num === 0;
  }

  /** Takes a form to be 0: "new" where it told something, "known" where it was so, else "no". */
  take(form: Form): "new" | "known" | "no" {
    const reduced = this.reduce(form);
    const [first] = reduced.row;
    if (first === undefined) return this.value(reduced).num === 0 ? "known" : "no";
    const [at, by] = first;
    const row = scaled(reduced, divide(one, by));
    for (const [other, held] of this.solved) {
      const has = held.row.get(at);
      if (has !== undefined) this.solved.set(other, plus(held, row, subtract(zero, has)));
    }
    this.solved.set(at, row);
    return "new";
  }
}

/** What the scene tells does not hold together, said where it stands. */
const apart = (path: string): SceneError => ({
  path,
  message: "angles and sides that hold together: with what stands before it, this cannot be",
});

/** The picture's equations of its angles and of its sides, with what is settled of each. */
interface Settled {
  readonly angles: Equations;
  readonly sides: Equations;
  /** An angle between two rays from one point, as a form of the directions. */
  wide(rays: readonly [Ray, Ray]): Form;
  long(side: string): Form;
}

/** Three points each two of which are on one line, and not all on one. */
function triplesOf({ points, lines }: Told): [string, string, string][] {
  const names = points.map((point) => point.name);
  const joined = (a: string, b: string) => rayOf(lines, a, b)?.line;
  return names.flatMap((a, i) =>
    names.slice(i + 1).flatMap((b, j) =>
      names.slice(i + j + 2).flatMap((c): [string, string, string][] => {
        const [ab, bc, ac] = [joined(a, b), joined(b, c), joined(a, c)];
        const closed = ab !== undefined && bc !== undefined && ac !== undefined;
        // Three points of one line make no triangle, and two lines share no two of them.
        return closed && ab !== bc ? [[a, b, c]] : [];
      }),
    ),
  );
}

/** The corners of a triangle, each with the side across from it. */
const acrossOf = ([a, b, c]: readonly [string, string, string]) => [
  { at: `${b}${a}${c}`, across: `${b}${c}` },
  { at: `${a}${b}${c}`, across: `${a}${c}` },
  { at: `${a}${c}${b}`, across: `${a}${b}` },
];

/**
 * The equations of the picture, everything told taken and everything that follows; with no number of
 * degrees taken where they are left out, so that what is settled then holds whatever they are.
 */
function equationsOf(told: Told, numbered: boolean): Settled | SceneError {
  const { lines, corners, alike, equal, parallel, lengths, regular } = told;
  const headings = headingsOf(told);
  const letters = [...new Set(corners.flatMap(({ letter }) => letter?.name ?? []))];
  const angles = new Equations(corners.map(({ degrees }) => degrees ?? 0));
  const sides = new Equations(lengths.map(({ length }) => length));
  const stretches = lines.flatMap(stretchesOn);

  const wide = ([a, b]: readonly [Ray, Ray]): Form => {
    const drawn = [a, b].map(
      ({ line, forward }) => (headings[line] as number) + (forward ? 0 : 180),
    ) as [number, number];
    const turn = turnTo(...drawn);
    // The directions' own difference is a whole number of half turns short of the angle drawn.
    const between = (headings[b.line] as number) - (headings[a.line] as number);
    const halves = Math.round((turn - between) / 180);
    const way = turn < 0 ? -1 : 1;
    return plus(number(way * halves * 180), minus(unknown(b.line), unknown(a.line)), fraction(way));
  };
  const long = (side: string): Form => {
    const line =
      lines.find((l) => side.length === 2 && [...side].every((p) => l.includes(p))) ?? "";
    const [from, to] = [...side].map((name) => line.indexOf(name)).sort((a, b) => a - b) as [
      number,
      number,
    ];
    return stretchesOn(line)
      .slice(from, to)
      .reduce((sum, one) => plus(sum, unknown(stretches.indexOf(one))), nothing);
  };
  const raysAt = (at: string): [Ray, Ray] => {
    const [from, middle, to] = [...at] as [string, string, string];
    return [rayOf(lines, middle, from) as Ray, rayOf(lines, middle, to) as Ray];
  };
  const settled: Settled = { angles, sides, wide, long };

  const corner = (i: number): Form => wide((corners[i] as Corner).rays);
  const toldAt = (at: number): Form => ({ ...nothing, told: new Map([[at, one]]) });
  const given: { readonly path: string; readonly of: Equations; readonly form: Form }[] = [
    ...regular.flatMap((figure, i) => [
      ...roundCorners(figure).map((at) => ({
        path: `/angles/regular/${i}`,
        of: angles,
        form: minus(wide(raysAt(at)), number(regularDegrees(figure.length))),
      })),
      ...roundSides(figure).map((side, _, all) => ({
        path: `/angles/regular/${i}`,
        of: sides,
        form: minus(long(side), long(all[0] as string)),
      })),
    ]),
    ...parallel.flatMap((group, i) =>
      group.slice(1).map((line) => {
        const first = group[0] as number;
        const halves = Math.round(((headings[line] as number) - (headings[first] as number)) / 180);
        const form = minus(minus(unknown(line), unknown(first)), number(halves * 180));
        return { path: `/angles/parallel/${i}`, of: angles, form };
      }),
    ),
    ...alike.flatMap((group, i) =>
      group.slice(1).map((other) => ({
        path: `/angles/alike/${i}`,
        of: angles,
        form: minus(corner(other), corner(group[0] as number)),
      })),
    ),
    ...equal.flatMap((group, i) =>
      group.slice(1).map((side) => ({
        path: `/angles/equal/${i}`,
        of: sides,
        form: minus(long(side), long(group[0] as string)),
      })),
    ),
    ...corners.flatMap(({ letter }, i) =>
      letter === null
        ? []
        : [
            {
              path: `/angles/corners/${i}/letter`,
              of: angles,
              form: minus(
                corner(i),
                unknown(lines.length + letters.indexOf(letter.name), fraction(letter.times)),
              ),
            },
          ],
    ),
    ...corners.flatMap(({ degrees }, i) =>
      degrees === null || !numbered
        ? []
        : [
            {
              path: `/angles/corners/${i}/degrees`,
              of: angles,
              form: minus(corner(i), toldAt(i)),
            },
          ],
    ),
    ...lengths.map(({ side }, i) => ({
      path: `/angles/lengths/${i}`,
      of: sides,
      form: minus(long(side), toldAt(i)),
    })),
  ];
  for (const { path, of, form } of given) if (of.take(form) === "no") return apart(path);

  const triples = triplesOf(told).map((triple) =>
    acrossOf(triple).map(({ at, across }) => ({ wide: wide(raysAt(at)), long: long(across) })),
  );
  // Each round takes an equation at least, and there are no more of them than unknowns.
  for (let more = true; more; ) {
    more = false;
    const follow = (of: Equations, form: Form): boolean => {
      const taken = of.take(form);
      if (taken === "new") more = true;
      return taken !== "no";
    };
    for (const triple of triples) {
      for (const [i, j] of [
        [0, 1],
        [1, 2],
        [0, 2],
      ] as const) {
        const [a, b] = [triple[i], triple[j]] as [(typeof triple)[0], (typeof triple)[0]];
        const [turn, length] = [minus(a.wide, b.wide), minus(a.long, b.long)];
        if (sides.isZero(length) && !follow(angles, turn)) return apart("/angles");
        if (angles.isZero(turn) && !follow(sides, length)) return apart("/angles");
      }
    }
    for (const form of closings(told, headings, angles, long)) {
      if (!follow(sides, form)) return apart("/angles/lengths");
    }
  }
  return settled;
}

/** How far each line is turned from one of them, from 0 to 179 degrees; null where it is not settled. */
function turnsFrom(first: number, lines: readonly string[], angles: Equations): (number | null)[] {
  return lines.map((_, line) => {
    const settled = angles.worked(minus(unknown(line), unknown(first)));
    if (settled === undefined || settled.value.den !== 1) return null;
    // A line runs both ways, so half a turn more is the same way with the sign turned.
    return ((settled.value.num % 180) + 180) % 180;
  });
}

/**
 * What the closed paths of the picture tell of its sides: those whose sides run two ways alone, or
 * three ways 60 degrees apart, where a step of the third is one of the second less one of the first.
 * The steps of each way then add up to nothing, those back taken away.
 */
function closings(
  told: Told,
  headings: readonly number[],
  angles: Equations,
  long: (side: string) => Form,
): Form[] {
  const { lines } = told;
  const forms: Form[] = [];
  const turns = lines.map((_, line) => turnsFrom(line, lines, angles));
  const same = (a: number, b: number) => turns[a]?.[b] === 0;
  const firsts = lines.flatMap((_, i) => (lines.some((_l, j) => j < i && same(i, j)) ? [] : [i]));
  /** Each way a set of lines runs, as so many steps of the first way and of the second. */
  const path = (ways: readonly { first: number; steps: readonly [number, number] }[]) => {
    const edges = lines.flatMap((line, i) => {
      const way = ways.find(({ first }) => same(first, i));
      if (way === undefined) return [];
      const back = Math.abs(turnTo(headings[way.first] as number, headings[i] as number)) > 90;
      const sign = back ? -1 : 1;
      return stretchesOn(line).map((side) => ({
        from: side[0] as string,
        to: side[1] as string,
        steps: way.steps.map((step) => scaled(long(side), fraction(sign * step))) as [Form, Form],
      }));
    });
    forms.push(...closed(edges));
  };
  for (const [i, a] of firsts.entries()) {
    for (const b of firsts.slice(i + 1)) {
      path([
        { first: a, steps: [1, 0] },
        { first: b, steps: [0, 1] },
      ]);
    }
    const sixth = firsts.find((one) => turns[a]?.[one] === 60);
    const third = firsts.find((one) => turns[a]?.[one] === 120);
    if (sixth === undefined || third === undefined) continue;
    // Each as it is drawn, whose arrow may point the other way than the turn from the first.
    const signed = (line: number, turn: number) => {
      const off = turnTo((headings[a] as number) + turn, headings[line] as number);
      return Math.abs(off) > 90 ? -1 : 1;
    };
    const [s, t] = [signed(sixth, 60), signed(third, 120)];
    path([
      { first: a, steps: [1, 0] },
      { first: sixth, steps: [0, s] },
      { first: third, steps: [-t, t] },
    ]);
  }
  return forms;
}

/** The sums that close each path of some edges: those of a tree from each point, and one edge more. */
function closed(
  edges: readonly { from: string; to: string; steps: readonly [Form, Form] }[],
): Form[] {
  const places = new Map<string, readonly [Form, Form]>();
  const forms: Form[] = [];
  const open = new Set(edges);
  const step = (at: readonly [Form, Form], by: readonly [Form, Form], sign: number) =>
    [0, 1].map((i) => plus(at[i] as Form, by[i] as Form, fraction(sign))) as [Form, Form];
  while (open.size > 0) {
    const next = [...open].find(({ from, to }) => places.has(from) || places.has(to));
    if (next === undefined) {
      for (const { from } of [...open].slice(0, 1)) places.set(from, [nothing, nothing]);
      continue;
    }
    open.delete(next);
    const [from, to] = [places.get(next.from), places.get(next.to)];
    if (from === undefined) places.set(next.from, step(to as [Form, Form], next.steps, -1));
    else if (to === undefined) places.set(next.to, step(from, next.steps, 1));
    else {
      const end = step(from, next.steps, 1);
      for (const i of [0, 1]) {
        const form = minus(end[i] as Form, to[i] as Form);
        if (form.row.size > 0) forms.push(form);
      }
    }
  }
  return forms;
}

const whole = (worked: Worked | undefined): number | null =>
  worked !== undefined && worked.value.den === 1 ? worked.value.num : null;

/**
 * What the scene tells comes to: each angle marked, which of them are equal whatever the numbers
 * are, each side, and each triangle; or the error, where what is told cannot be all at once.
 */
export function settle(
  told: Told,
): Pick<Angles, "worked" | "classes" | "sides" | "triangles"> | SceneError {
  const all = equationsOf(told, true);
  if ("path" in all) return all;
  // With fewer equations the same things hold together, so nothing is refused the second time.
  const shape = equationsOf(told, false) as Settled;
  const { corners, lines } = told;
  const worked = corners.map(({ rays }) => all.angles.worked(all.wide(rays)) ?? null);
  const wrong = worked.findIndex(
    (one) => one !== null && (one.value.num <= 0 || compare(one.value, fraction(180)) >= 0),
  );
  if (wrong !== -1) return apart(`/angles/corners/${wrong}`);
  const classes = corners.map(({ rays }, i) => {
    const equal = corners.findIndex((other) =>
      shape.angles.isZero(minus(shape.wide(other.rays), shape.wide(rays))),
    );
    return equal === -1 ? i : equal;
  });
  const spans = lines.flatMap((line) =>
    [...line].flatMap((from, i) => [...line.slice(i + 1)].map((to) => `${from}${to}`)),
  );
  const sides = spans.flatMap((side) => {
    const long = all.sides.worked(all.long(side));
    return long === undefined ? [] : [{ side, worked: long }];
  });
  const short = sides.find(({ worked: { value } }) => value.num <= 0);
  if (short !== undefined) return apart("/angles/lengths");
  return { worked, classes, sides, triangles: trianglesOf(told, all) };
}

/** Each three points joined two by two, with its angles and, where just two sides are equal, those. */
function trianglesOf(told: Told, { angles, sides, wide, long }: Settled): Joined[] {
  return triplesOf(told).map((points) => {
    const at = acrossOf(points);
    const across = at.map((corner) => corner.across);
    const degrees = at.map((corner) => {
      const [from, middle, to] = [...corner.at] as [string, string, string];
      const rays = [rayOf(told.lines, middle, from), rayOf(told.lines, middle, to)];
      return whole(angles.worked(wide(rays as [Ray, Ray])));
    });
    const pairs = across.flatMap((a, i) => across.slice(i + 1).map((b) => [a, b] as const));
    const [equal, ...more] = pairs.filter(([a, b]) => sides.isZero(minus(long(a), long(b))));
    return { points, degrees, equal: equal === undefined || more.length > 0 ? null : equal };
  });
}
