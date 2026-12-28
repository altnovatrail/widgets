// What the numbers of a scene of strips come to, by exact arithmetic: the number of a unit and of
// each whole, found one after another from the braces that tell a number, and with them the amount
// every brace stands over. A number supposed is taken first, and the braces that tell theirs only
// for what it leaves open, so that the first of them it breaks is the one to ring. The part that is
// the same in several strips is an unknown of its own, found with the unit from two braces at once
// where no brace leaves one of the two alone open.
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
  askedAt,
  fourFigures,
  maxNumber,
  maxPieces,
  maxPiecesBeside,
  maxThin,
  maxWidePieces,
  maxWidePiecesBeside,
  type Over,
  SHARE,
  type Strip,
  type StripsRead,
  shareOf,
} from "./strips.js";

/** The parts of a strip cut by a size: its full pieces, and what is left over. */
export interface Pieces {
  readonly full: number;
  readonly rest: number;
}

/** What a scene's numbers come to: the unit's, null where no strip has units, and each strip's. */
export interface Amounts {
  readonly unit: number | null;
  /** The number of the part that is the same in several strips, null where no strip has it. */
  readonly same: number | null;
  /** Each strip's whole amount, by its ID. */
  readonly whole: ReadonlyMap<string, number>;
  /** The amount each brace stands over, in the scene's order. */
  readonly braces: readonly number[];
}

/** What a number supposed makes: the unit's, each brace's amount, and the one that does not fit. */
export interface Tried {
  readonly unit: Fraction | null;
  readonly braces: readonly Fraction[];
  /** The first brace whose number the supposition breaks, by its place, or null. */
  readonly broken: number | null;
}

/** A number supposed: of the unit, or of the "?". */
export type Supposed = { readonly unit: number } | { readonly asked: number };

const ZERO = fraction(0);
const ONE = fraction(1);

/** Whether an amount is a whole number of things from 1 to the greatest a scene tells. */
export const isWhole = (n: Fraction): boolean => n.den === 1 && n.num >= 1 && n.num <= maxNumber;

/** The unit, as an unknown among the wholes, which go by their strips' IDs: no ID is a "". */
const UNIT = "";
/** The part that is the same in several strips, an unknown no strip's ID names either. */
const SAME_PART = "=";

/** An amount as so many of each unknown and a number. */
interface Form {
  readonly of: ReadonlyMap<string, Fraction>;
  readonly fixed: Fraction;
}

const unitForm: Form = { of: new Map([[UNIT, ONE]]), fixed: ZERO };

const plus = (a: Form, b: Form, sign: 1 | -1): Form => {
  const of = new Map(a.of);
  for (const [unknown, times] of b.of) {
    const next = add(of.get(unknown) ?? ZERO, multiply(times, fraction(sign)));
    if (next.num === 0) of.delete(unknown);
    else of.set(unknown, next);
  }
  return { of, fixed: add(a.fixed, multiply(b.fixed, fraction(sign))) };
};

const wholeForm = (strip: Strip): Form =>
  strip.form === "units"
    ? {
        of: new Map([
          ...(strip.units === 0 ? [] : ([[UNIT, fraction(strip.units)]] as const)),
          ...(strip.same ? ([[SAME_PART, ONE]] as const) : []),
        ]),
        fixed: fraction(strip.more),
      }
    : { of: new Map([[strip.id, ONE]]), fixed: ZERO };

/** The share of a whole that is left after some of its cuts. */
export const leftAfter = (strip: Extract<Strip, { readonly form: "into" }>, cuts: number) =>
  strip.cuts
    .slice(0, cuts)
    .reduce((left, cut) => multiply(left, fraction(cut.parts - cut.taken, cut.parts)), ONE);

const formOf = (strips: readonly Strip[], over: Over): Form => {
  const strip = (id: string) => strips.find((one) => one.id === id) as Strip;
  if (over.of === "strip") return wholeForm(strip(over.strip));
  if (over.of === "units") {
    return { of: new Map([[UNIT, fraction(over.to - over.from + 1)]]), fixed: ZERO };
  }
  if (over.of === "difference") {
    return plus(wholeForm(strip(over.more)), wholeForm(strip(over.than)), -1);
  }
  if (over.of === "same") return { of: new Map([[SAME_PART, ONE]]), fixed: ZERO };
  if (over.of === "all") {
    const [first, ...rest] = strips.map(wholeForm);
    return rest.reduce((sum, form) => plus(sum, form, 1), first as Form);
  }
  const cut = strip(over.strip) as Extract<Strip, { readonly form: "into" }>;
  const at = over.of === "left" ? over.after : over.cut - 1;
  const left = leftAfter(cut, at);
  const { num, den } = shareOf(strips, over) ?? { num: 1, den: 1 };
  const share = over.of === "left" ? left : multiply(left, fraction(num, den));
  return { of: new Map([[over.strip, share]]), fixed: ZERO };
};

/** What a form comes to at the unknowns found, or null while one of them is open. */
function comesTo(form: Form, found: ReadonlyMap<string, Fraction>): Fraction | null {
  let sum = form.fixed;
  for (const [unknown, times] of form.of) {
    const value = found.get(unknown);
    if (value === undefined) return null;
    sum = add(sum, multiply(times, value));
  }
  return sum;
}

/** Finds the one unknown a form leaves open from the number it comes to; whether it found one. */
function finds(form: Form, number: Fraction, found: Map<string, Fraction>): boolean {
  const open = [...form.of].filter(([unknown]) => !found.has(unknown));
  const [one] = open;
  if (one === undefined || open.length > 1) return false;
  const [unknown, times] = one;
  const rest = [...form.of].reduce(
    (sum, [other, n]) => add(sum, multiply(n, found.get(other) ?? ZERO)),
    form.fixed,
  );
  found.set(unknown, divide(subtract(number, rest), times));
  return true;
}

interface Told {
  readonly form: Form;
  readonly number: Fraction;
}

/** A form with every unknown found put in: what is still open, and the number it comes to. */
function openIn({ form, number }: Told, found: ReadonlyMap<string, Fraction>): Told {
  const of = new Map([...form.of].filter(([unknown]) => !found.has(unknown)));
  const known = comesTo(
    { of: new Map([...form.of].filter(([u]) => found.has(u))), fixed: form.fixed },
    found,
  );
  return { form: { of, fixed: ZERO }, number: subtract(number, known as Fraction) };
}

/**
 * Finds the part that is the same from two of what is told, each open in it and the unit alone: the
 * unit taken away from the two. The unit is then found from either.
 */
function findsSame(told: readonly Told[], found: Map<string, Fraction>): boolean {
  const both = told
    .map((one) => openIn(one, found))
    .filter(({ form: { of } }) => of.size === 2 && of.has(UNIT) && of.has(SAME_PART))
    .map(({ form: { of }, number }) => {
      const units = of.get(UNIT) as Fraction;
      return { same: divide(of.get(SAME_PART) as Fraction, units), number: divide(number, units) };
    });
  for (const [i, a] of both.entries()) {
    const b = both.slice(i + 1).find(({ same }) => compare(same, a.same) !== 0);
    if (b === undefined) continue;
    found.set(SAME_PART, divide(subtract(a.number, b.number), subtract(a.same, b.same)));
    return true;
  }
  return false;
}

/** The unknowns found from what is told, the first first: again from the first at each one found. */
function solved(
  told: readonly Told[],
  found: Map<string, Fraction>,
): ReadonlyMap<string, Fraction> {
  const one = told.some(({ form, number }) => finds(form, number, found)) || findsSame(told, found);
  return one ? solved(told, found) : found;
}

const toldOf = (scene: Pick<StripsRead, "strips" | "braces">): (Told | null)[] =>
  scene.braces.map(({ over, number }) =>
    number === null || number === SHARE
      ? null
      : { form: formOf(scene.strips, over), number: fraction(number) },
  );

const isTold = (one: Told | null): one is Told => one !== null;

/**
 * What a number supposed makes of the scene, its strips as long as they are. Of the braces it breaks
 * the first named is one a step does not hide, `hides` by its place, where there is one.
 */
export function tried(
  scene: Pick<StripsRead, "strips" | "braces" | "unit">,
  supposed: Supposed,
  hides: (brace: number) => boolean = () => false,
): Tried {
  const told = toldOf(scene);
  const forms = scene.braces.map(({ over }) => formOf(scene.strips, over));
  const asked = askedAt(scene);
  const found = new Map<string, Fraction>();
  if ("unit" in supposed) found.set(UNIT, fraction(supposed.unit));
  const first =
    "asked" in supposed ? [{ form: forms[asked] as Form, number: fraction(supposed.asked) }] : [];
  const unit = scene.unit === null ? [] : [{ form: unitForm, number: fraction(scene.unit) }];
  // The unit told stands whatever is supposed, so that a "?" it settles is the one that breaks.
  solved([...unit, ...first, ...told.filter(isTold)], found);
  const braces = forms.map((form) => comesTo(form, found) as Fraction);
  const wholes = scene.strips.map((strip) => comesTo(wholeForm(strip), found) as Fraction);
  const breaks = (number: Fraction, i: number) => compare(braces[i] as Fraction, number) !== 0;
  const all = told.flatMap((one, i) => (one !== null && breaks(one.number, i) ? [i] : []));
  let broken = all.find((i) => !hides(i)) ?? all[0] ?? -1;
  // A "?" that the numbers told leave nothing open is broken itself.
  if (broken === -1 && "asked" in supposed && breaks(fraction(supposed.asked), asked)) {
    broken = asked;
  }
  // So is one where every number told holds, but some amount is no whole number of things.
  const one = found.get(UNIT) ?? null;
  const same = found.get(SAME_PART);
  const parts = [one, same].filter((n) => n !== null && n !== undefined);
  const amounts = [...parts, ...wholes, ...braces];
  if (broken === -1 && !amounts.every(isWhole)) broken = asked;
  return {
    unit: one,
    braces: braces.map((amount, i) =>
      "asked" in supposed && i === asked ? fraction(supposed.asked) : amount,
    ),
    broken: broken === -1 ? null : broken,
  };
}

/** The pieces a strip of an amount is cut into by a size. */
export const piecesOf = (amount: number, size: number): Pieces => ({
  full: Math.floor(amount / size),
  rest: amount % size,
});

/**
 * How many parts a strip shows at most, each with a width of its own; a whole cut into parts none,
 * its parts held by how thin they get.
 */
export function partsShown(strip: Strip, whole: number): number {
  if (strip.form === "units") return strip.units + Number(strip.more > 0 || strip.same);
  if (strip.form === "into") return 0;
  const { full, rest } = piecesOf(whole, strip.size);
  return full + Number(rest > 0);
}

/**
 * How many times the longest strip may be longer than a part, so that the part holds its number:
 * fewer where the number has four figures, and fewer beside a brace by all the strips.
 */
function widthsFor(number: number, beside: boolean): number {
  if (number >= fourFigures) return beside ? maxWidePiecesBeside : maxWidePieces;
  return beside ? maxPiecesBeside : maxPieces;
}

/**
 * What the scene's numbers come to, or undefined with why they do not: a strip whose amount no
 * number tells, two numbers that disagree, an amount that is no whole number of things from 1 to
 * maxNumber — a part of any cut among them —, more parts than a panel shows, a part too thin beside
 * the longest strip for its number, and a whole whose thinnest part would be less than a 24th of
 * the longest strip.
 */
export function amountsOf(
  scene: Pick<StripsRead, "strips" | "braces" | "unit" | "numbers">,
  errors: SceneError[],
): Amounts | undefined {
  const { strips, braces, unit } = scene;
  const before = errors.length;
  const units = strips.some((strip) => strip.form === "units" && strip.units > 0);
  if (unit !== null && !units) {
    errors.push({ path: "/strips/unit", message: "a strip of units" });
    return undefined;
  }
  const told = toldOf(scene);
  const unitTold = unit === null ? [] : [{ form: unitForm, number: fraction(unit) }];
  const found = solved([...unitTold, ...told.filter(isTold)], new Map());
  const whole = new Map<string, number>();
  for (const [i, strip] of strips.entries()) {
    const path = `/strips/bars/${i}`;
    const amount = comesTo(wholeForm(strip), found);
    if (amount === null) {
      errors.push({ path, message: "a strip whose amount the numbers told give" });
      continue;
    }
    const each = strip.form === "units" && strip.units > 0 ? found.get(UNIT) : amount;
    const same = strip.form === "units" && strip.same ? found.get(SAME_PART) : amount;
    if (![amount, each, same].every((n) => isWhole(n as Fraction))) {
      errors.push({ path, message: `amounts of whole numbers from 1 to ${maxNumber}` });
      continue;
    }
    if (strip.form === "into") {
      const parts = strip.cuts.map((cut, k) =>
        divide(multiply(amount, leftAfter(strip, k)), fraction(cut.parts)),
      );
      if (!parts.every(isWhole)) {
        errors.push({ path: `${path}/into`, message: "parts of whole numbers" });
      }
    }
    if (strip.form === "by" && strip.size > amount.num) {
      errors.push({ path: `${path}/by`, message: "a size the strip holds" });
    }
    whole.set(strip.id, amount.num);
  }
  if (errors.length > before) return undefined;
  const amounts = braces.map(({ over }) => comesTo(formOf(strips, over), found) as Fraction);
  for (const [i, amount] of amounts.entries()) {
    const path = `/strips/braces/${i}`;
    if (!isWhole(amount)) {
      const message = `an amount of a whole number from 1 to ${maxNumber}`;
      errors.push({ path, message });
    }
    const number = braces[i]?.number ?? null;
    if (typeof number === "number" && compare(amount, fraction(number)) !== 0) {
      errors.push({ path: `${path}/number`, message: "a number the others agree with" });
    }
  }
  const beside = braces.some(({ over }) => over.of === "all");
  const most = widthsFor(1, beside);
  // A number to write of four figures stands in the units as the answer does.
  const written = Math.max(0, ...(scene.numbers ?? []).filter((n) => n >= fourFigures));
  const longest = Math.max(...whole.values());
  const same = found.get(SAME_PART)?.num ?? null;
  const unitOf = (strip: Strip) =>
    strip.form === "units" && strip.units > 0 ? (found.get(UNIT) as Fraction).num : null;
  for (const [i, strip] of strips.entries()) {
    const path = `/strips/bars/${i}`;
    const amount = whole.get(strip.id) as number;
    if (partsShown(strip, amount) > most) {
      errors.push({ path, message: `at most ${most} parts of a strip` });
    }
    const each = strip.form === "by" ? strip.size : strip.form === "units" ? unitOf(strip) : null;
    const held = strip.form === "units" ? Math.max(each ?? 0, written) : (each ?? 0);
    const widths = widthsFor(held, beside);
    if (each !== null && longest > each * widths) {
      errors.push({
        path,
        message: `equal parts no thinner than a ${widths}th of the longest strip`,
      });
    }
    // Of one figure a number needs half the room.
    const thinnest =
      strip.form === "units" && strip.more >= 10 ? widthsFor(strip.more, beside) : maxThin;
    if (strip.form === "units" && strip.more > 0 && longest > strip.more * thinnest) {
      errors.push({
        path: `${path}/more`,
        message: `a part no thinner than a ${thinnest}th of the longest strip`,
      });
    }
    if (strip.form === "units" && strip.same && longest > (same as number) * maxThin) {
      const message = `a part no thinner than a ${maxThin}th of the longest strip`;
      errors.push({ path: `${path}/more`, message });
    }
    if (strip.form !== "into") continue;
    const thin = strip.cuts.reduce((n, cut) => n * cut.parts, 1);
    if (longest * thin > amount * maxThin) {
      errors.push({ path, message: "parts no thinner than a 24th of the longest strip" });
    }
  }
  if (errors.length > before) return undefined;
  return {
    unit: units ? (found.get(UNIT) as Fraction).num : null,
    same,
    whole,
    braces: amounts.map((amount) => amount.num),
  };
}
