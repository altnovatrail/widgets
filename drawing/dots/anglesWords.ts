// What stands on the picture of angles and may come to stand there: the degrees, the letter or the
// question of an angle, the length of a side, and the answer of a goal with the sum it comes from.
import { compare, type Fraction, fraction, fractionText } from "../../cores/arith.js";
import { type Angles, anglePart, type Ray, rayOf, type Worked } from "../../kinds/dots/angles.js";
import { askedOf, equalTold } from "../../kinds/dots/anglesPlay.js";
import type { Scene } from "../../kinds/dots/kind.js";
import { stretchPart } from "../../kinds/dots/pieces.js";
import type { LaidAngles } from "./anglesForm.js";

export const DEGREE = "°";

/** So many of a number told, as a sum writes them: "14° + 14°", "70° ÷ 2". */
function termWords(of: string, by: Fraction): string {
  const times = Math.abs(by.num);
  return by.den === 1 && times <= 3
    ? Array.from({ length: times }, () => of).join(by.num < 0 ? " − " : " + ")
    : `${of}${times === 1 ? "" : ` × ${times}`}${by.den === 1 ? "" : ` ÷ ${by.den}`}`;
}

/**
 * How a number comes from those told: what is added first, then what is taken away; null where one
 * number told is the answer itself, or none was.
 */
export function sumOf({ value, terms, rest }: Worked, mark: string): string | null {
  const [only] = terms;
  if (only === undefined) return null;
  const same = terms.length === 1 && rest.num === 0 && compare(only.by, fraction(1)) === 0;
  if (same) return null;
  const parts = [
    ...(rest.num === 0
      ? []
      : [
          {
            sign: rest.num,
            words: `${fractionText(fraction(Math.abs(rest.num), rest.den))}${mark}`,
          },
        ]),
    ...terms.map(({ of, by }) => ({ sign: by.num, words: termWords(`${of}${mark}`, by) })),
  ].sort((a, b) => Number(a.sign < 0) - Number(b.sign < 0));
  const said = parts
    .map(
      ({ sign, words }, i) =>
        `${sign < 0 ? (i === 0 ? "−" : " − ") : i === 0 ? "" : " + "}${words}`,
    )
    .join("");
  return `${said} = ${value.num}${mark}`;
}

/** A length with the scene's unit where it has one: "9 cm". */
export const lengthSaid = (length: number, unit: string | null): string =>
  unit === null ? String(length) : `${length} ${unit}`;

/** What a goal asks of the picture, as the tutor writes it. */
export function answerOf(scene: Scene, angles: Angles): LaidAngles["answer"] {
  const { goal } = scene;
  if (goal === null || !("angles" in goal)) return null;
  const worked = askedOf(angles, goal.angles);
  if (worked === null || worked === undefined) return null;
  if ("angle" in goal.angles) {
    const sum = sumOf(worked, DEGREE);
    return { part: anglePart(goal.angles.angle), words: `${worked.value.num}${DEGREE}`, sum };
  }
  const { side } = goal.angles as { readonly side: string };
  const sum = sumOf(worked, "");
  const words = lengthSaid(worked.value.num, angles.unit);
  const unit = angles.unit === null ? "" : ` ${angles.unit}`;
  return { part: sidePart(side), words, sum: sum === null ? null : `${sum}${unit}` };
}

export const sidePart = (side: string): string => stretchPart(side[0] as string, side[1] as string);

/** An angle before the picture is laid: one the scene marks, or one an option's equal sides show. */
export interface Marked {
  readonly at: string;
  readonly rays: readonly [Ray, Ray];
  readonly corner: number | null;
  readonly value: number | null;
}

/**
 * The angles of the picture: those marked, and, where the scene plays suppose, each other one of a
 * triangle that is settled, which an option's two equal sides may show.
 */
export function markedOf(scene: Scene, angles: Angles): Marked[] {
  const marked = angles.corners.map(({ at, rays }, corner): Marked => {
    const worked = angles.worked[corner];
    return {
      at,
      rays,
      corner,
      value: worked !== null && worked?.value.den === 1 ? worked.value.num : null,
    };
  });
  if (!scene.plays.has("suppose")) return marked;
  const key = ({ rays }: Pick<Marked, "rays">) =>
    rays
      .map(({ line, forward }) => `${line}${forward}`)
      .sort()
      .join();
  for (const { points, degrees } of angles.triangles) {
    for (const [i, middle] of points.entries()) {
      const [from, to] = points.filter((_, j) => j !== i) as [string, string];
      const rays = [rayOf(angles.lines, middle, from), rayOf(angles.lines, middle, to)];
      const one = { at: `${from}${middle}${to}`, rays: rays as [Ray, Ray], corner: null };
      const known = marked.some((other) => other.at[1] === middle && key(other) === key(one));
      if (!known && degrees[i] !== null) marked.push({ ...one, value: degrees[i] as number });
    }
  }
  return marked;
}

/**
 * What the scene writes on an angle: its degrees, its letter, or a question where a goal asks it. The
 * small square of a right angle says its degrees, where nothing else marks it.
 */
export function wordsOf(scene: Scene, angles: Angles, corner: number): string {
  const one = angles.corners[corner] as Angles["corners"][number];
  const told = toldWords(angles, corner);
  if (told !== "") return isSquare(angles, corner) ? "" : told;
  const { goal } = scene;
  const asked = goal !== null && "angles" in goal ? goal.angles : null;
  return asked !== null && "angle" in asked && asked.angle === one.at ? "?" : "";
}

/** Whether an angle is marked by a small square: a right one told, in no group said to be equal. */
export const isSquare = (angles: Angles, corner: number): boolean =>
  angles.corners[corner]?.degrees === 90 && !angles.alike.some((group) => group.includes(corner));

/** The number or the letter told of an angle, which it brings to one it is carried to. */
export function toldWords(angles: Angles, corner: number): string {
  const { degrees, letter } = angles.corners[corner] as Angles["corners"][number];
  if (degrees !== null) return `${degrees}${DEGREE}`;
  return letter === null ? "" : `${letter.times === 1 ? "" : letter.times}${letter.name}`;
}

/** Everything that may be written on an angle, the widest of which has its room. */
export function mayWrite(scene: Scene, angles: Angles, one: Marked): string[] {
  const own = one.value === null ? [] : [`${one.value}${DEGREE}`];
  if (one.corner === null) return own;
  const { degrees } = angles.corners[one.corner] as Angles["corners"][number];
  const { goal } = scene;
  const asked =
    goal !== null && "angles" in goal && "angle" in goal.angles ? goal.angles.angle : "";
  const carried = scene.plays.has("carry") ? equalTold(angles, one.corner) : [];
  return [
    wordsOf(scene, angles, one.corner),
    ...(asked === one.at || scene.plays.has("suppose") ? own : []),
    ...(scene.plays.has("fill") && degrees === null
      ? scene.box.map((number) => `${number}${DEGREE}`)
      : []),
    ...(degrees === null ? carried.map((from) => toldWords(angles, from)) : []),
  ];
}
