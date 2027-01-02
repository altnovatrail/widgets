// What the engines' tests of dots share: the scene vectors with a start that the panel draws, a
// move made by touch on the parts the widget reports, and the plays of the vectors, split into
// shares, as every kind's are in `drawing/play.engines.ts`; a check of several bands, a stick
// laid on a text and a picture read another way, which a fork's option plays and no tap makes, the
// stick across of a sign moved, which no tap lifts, and a staircase's steps pushed on a scene whose
// sides take other taps, by their handles; any other stick of a text moved, two halves of squares
// joined and a length written on a side, by two taps. The panel has no motion, so each vector is
// played once, at once.

import { anglePart } from "../../kinds/dots/angles.ts";
import { bulgePart, hollowPart } from "../../kinds/dots/arcs.ts";
import { bandPart } from "../../kinds/dots/bands.ts";
import { copyPart, newCopyPart } from "../../kinds/dots/copies.ts";
import { dots } from "../../kinds/dots/index.ts";
import { pointPart, stretchPart } from "../../kinds/dots/pieces.ts";
import { edgePart, PLANE_PART, stepsOf } from "../../kinds/dots/plane.ts";
import { areaPart } from "../../kinds/dots/regions.ts";
import { LEFT_BUTTON, RIGHT_BUTTON } from "../../kinds/dots/roundsParts.ts";
import { boxPart, piecePart } from "../../kinds/dots/scene.ts";
import { APART_BUTTON } from "../../kinds/dots/sheet.ts";
import { HEIGHT_BUTTON, topPart } from "../../kinds/dots/triangle.ts";
import { parts as partsOf } from "../../template/harness.ts";
import {
  byHandle,
  click,
  namedIn,
  type Played,
  playable,
  stillPlays,
  type Tab,
} from "../play.engines.ts";
import { SAMPLE } from "./sample.ts";

type Move =
  | { pick: number }
  | { keep: Record<string, never> }
  | { drop: number[] }
  | { check: string[] }
  | { lay: string }
  | { move: { from: string; to: string } }
  | { walk: number }
  | { write: { side: number; length: number } }
  | { measure: { side: string; shorts: number } }
  | { push: "across" | "down" }
  | { join: [string, string] }
  | { draw: string }
  | { apart: Record<string, never> }
  | { height: Record<string, never> }
  | { slide: number }
  | { link: [string, string] }
  | { prolong: string }
  | { carry: { from: string; to: string } }
  | { tick: string }
  | { fill: { at: string; degrees: number } }
  | { pass: { from: string; to: string } }
  | { fit: { bulge: number; hollow: number } }
  | { back: number }
  | { shift: { dot: string; to: number } }
  | { arc: { at: string; pi: number } }
  | {
      suppose:
        | { sides: string[] }
        | { outer: number[] }
        | { halves: string }
        | { sticks: { from?: string; to: string }[] }
        | { stroke: string[] }
        | { cut: number }
        | { area: string }
        | { links: [string, string][] }
        | { laid: { in: string; degrees: number[] } }
        | { equal: [string, string] }
        | { areas: { add: string[]; less?: string[] } }
        | { counted: { bulges: number[]; hollows: number[] } }
        | { taken: { above?: string[]; below?: string[] } };
    }
  | { choose: number | string };
export type Vector = Played<unknown, Move>;

/** The scene vectors of dots with a start that the engines play, by their files' names. */
export const vectors = playable<Vector>(new URL("../../kinds/dots/vectors/", import.meta.url));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/** A side, an angle or a triangle by its points, as a move may name it otherwise than its part does: "seg:B-A", "angle:CAB", "area:CAB". */
const respelled = (id: string): string[] => {
  const [kind, names = ""] = id.split(":");
  const turned = [...names].reverse();
  const round = turned.map((_, i) => [...turned.slice(i), ...turned.slice(0, i)]);
  const all = kind === "area" ? [...round, ...round.map((one) => [...one].reverse())] : [turned];
  return all.map((one) => `${kind}:${one.join("")}`);
};

const sidePart = (side: string) => stretchPart(side[0] as string, side[1] as string);

/**
 * The part a move is a tap on: a piece, the empty copy, a copy kept, a band, an empty place of
 * sticks by its name, a stick of a text lifted, a half of a square to join, a point of a figure to
 * draw, a side walked or a length is written on, or one said by the short ones, the figure whose
 * steps are pushed, the button that draws a sheet's parts apart or a height, a place a top slides to,
 * a point to join, a side of a picture of angles, an angle to carry or to write on, a piece whose area
 * is passed on, a bulge moved or taken back, a dividing point or a half circle of a line, a thing
 * among the options.
 */
export function partOf(move: Exclude<Move, { suppose: unknown }>): string {
  if ("pick" in move) return piecePart(move.pick);
  if ("keep" in move) return newCopyPart;
  if ("check" in move) return bandPart(move.check[0] as string);
  if ("lay" in move) return move.lay;
  if ("move" in move) return move.move.from;
  if ("walk" in move) return edgePart(move.walk);
  if ("write" in move) return edgePart(move.write.side);
  if ("measure" in move) return move.measure.side;
  if ("push" in move) return PLANE_PART;
  if ("join" in move) return move.join[0];
  if ("draw" in move) return pointPart(move.draw);
  if ("apart" in move) return APART_BUTTON;
  if ("height" in move) return HEIGHT_BUTTON;
  if ("slide" in move) return topPart(move.slide);
  if ("link" in move) return pointPart(move.link[0]);
  if ("prolong" in move) return sidePart(move.prolong);
  if ("tick" in move) return sidePart(move.tick);
  if ("carry" in move) return anglePart(move.carry.from);
  if ("fill" in move) return anglePart(move.fill.at);
  if ("pass" in move) return areaPart(move.pass.from);
  if ("fit" in move) return bulgePart(move.fit.bulge);
  if ("back" in move) return bulgePart(move.back);
  if ("shift" in move) return move.shift.dot;
  if ("arc" in move) return move.arc.at;
  return "drop" in move ? copyPart(move.drop) : boxPart(move.choose);
}

/**
 * The side whose tap pushes the steps of a way: the first step of it, on a scene whose sides take no
 * tap of a walk or a write; undefined on any other, whose push is its handle's.
 */
function stepPushed(scene: unknown, way: "across" | "down"): string | undefined {
  const read = dots.read(scene);
  if (!read.ok || read.scene.plane === null) return undefined;
  const { plane, plays } = read.scene;
  if (plays.has("walk") || plays.has("write")) return undefined;
  const step = stepsOf(plane).indexOf(way);
  return step === -1 ? undefined : edgePart(step + 1);
}

/**
 * A dividing point moved by one, by a tap on it, where the ring of the one chosen is not round it
 * yet, and one on its arrow; moved farther, a state for each unit, it goes by its handle.
 */
async function shift(page: Tab, { scene, sequences }: Vector, move: { dot: string; to: number }) {
  const read = dots.read(scene);
  const parts = await partsOf(page);
  const at = parts.get(move.dot);
  const line = parts.get("line");
  const length = read.ok && read.scene.rounds?.of === "halves" ? read.scene.rounds.length : 0;
  if (at === undefined || line === undefined)
    throw new Error(`no ${move.dot} of ${sequences.length}`);
  const middle = at.x + at.width / 2;
  const by = move.to - Math.round(((middle - line.x) * length) / line.width);
  if (Math.abs(by) !== 1) return byHandle(page, "shift", move);
  const ring = page.locator("#widget iframe").contentFrame().locator(".point-chosen");
  const round = (await ring.count()) === 0 ? null : await ring.boundingBox();
  if (round === null || Math.abs(round.x + round.width / 2 - middle) > 1) await click(page, at);
  return click(page, parts.get(by === -1 ? LEFT_BUTTON : RIGHT_BUTTON));
}

/**
 * A move as the learner makes it: one tap on the part it names, within its outline where it has
 * one; steps pushed, on a step of their way; a check of several bands, a stick laid on a text, an
 * option's reading and a push no tap makes, by its handle, and so the stick across of a sign, whose
 * square is one target that gives its upright stick alone; any other stick of a text moved by a tap
 * that lifts it and one on the empty place it goes to, two halves or two points joined by one on each, an angle
 * carried to another, or an area passed on, by one on each or written on by a tap on it and one on its number, and a
 * length written, or a side said by the short ones, by a tap on its side and one on its number,
 * which no part moves between; a bulge moved by a tap on it and one on its hollow, a half circle's
 * length as a side's, and a dividing point as `shift` says.
 */
export async function touch(page: Tab, vector: Vector, move: Move): Promise<void> {
  if ("check" in move && move.check.length > 1)
    return byHandle(page, "check", { bands: move.check });
  if ("suppose" in move) return byHandle(page, "suppose", move.suppose);
  if ("lay" in move && move.lay.startsWith("s")) return byHandle(page, "lay", { at: move.lay });
  if ("move" in move && move.move.from.endsWith(":across"))
    return byHandle(page, "move", move.move);
  if ("shift" in move) return shift(page, vector, move.shift);
  const parts = await partsOf(page);
  if ("push" in move) {
    const step = stepPushed(vector.scene, move.push);
    if (step === undefined) return byHandle(page, "push", { steps: move.push });
    return click(page, parts.get(step));
  }
  const part = (id: string) =>
    [id, ...respelled(id)].map((one) => parts.get(one)).find((one) => one !== undefined);
  await click(page, part(partOf(move)));
  if ("join" in move) await click(page, parts.get(move.join[1]));
  if ("link" in move) await click(page, parts.get(pointPart(move.link[1])));
  if ("carry" in move) await click(page, part(anglePart(move.carry.to)));
  if ("pass" in move) await click(page, part(areaPart(move.pass.to)));
  if ("fill" in move) await click(page, parts.get(boxPart(move.fill.degrees)));
  if ("move" in move) await click(page, parts.get(move.move.to));
  if ("write" in move) await click(page, parts.get(boxPart(move.write.length)));
  if ("fit" in move) await click(page, parts.get(hollowPart(move.fit.hollow)));
  if ("arc" in move) await click(page, parts.get(boxPart(move.arc.pi)));
  if ("measure" in move) await click(page, parts.get(boxPart(move.measure.shorts)));
}

/**
 * The plays of a panel with no motion: how long a vector's plays take, as a count; the files of
 * the shares, `vectors-<n>.engines.test.ts` beside this module, in order; and the plays of a share
 * of the scene vectors, in Chromium every vector the panel draws, in WebKit and Firefox the sample
 * `SAMPLE`.
 */
export const { weight, shares, playShare } = stillPlays(import.meta.url, {
  kind: "dots",
  vectors,
  sample: SAMPLE,
  touch,
});
