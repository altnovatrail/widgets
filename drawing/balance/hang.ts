// One balance as the panel hangs it, in CSS pixels: a stand with its number, a beam through its pivot
// tilted to the lower pan or level, and two pans hanging from it, each pan's things on it in lines, so
// many of each; under its foot, where the learner may share its pans, a pill; and what a fork supposes
// taken off a pan faded, what it supposes put on it drawn there. layout.ts says where each stands,
// trialLayout.ts lays the one the learner weighs on. Nothing here names the DOM.
import type { Supposed } from "../../kinds/balance/level.js";
import { panThings, sharePart } from "../../kinds/balance/parts.js";
import type { Item, Scene, Tilt } from "../../kinds/balance/scene.js";
import type { Look, Picture } from "../../kinds/line/things.js";
import { reckon } from "../cards/picture.js";
import type { Box, Point } from "../frame.js";
import { bar, circle, type Drawn, path, rect, words } from "../line/shapes.js";
import type { Shown } from "./picture.js";
import { panWidth, type Sizes } from "./sizes.js";
import { type Language, type Side, said } from "./text.js";

/** A thing on a pan, or a picture in an option, where it lies. */
export interface Placed {
  /** The part it is: a thing on a pan, or the option it pictures. */
  readonly id: string;
  readonly shown: Shown;
  readonly box: Box;
  /** The thing it is, by its ID, on a pan; none for an option picture. */
  readonly thing?: string;
  /** Faded where a supposition takes it off its pan; laid on where one puts it there, no part. */
  readonly look?: "off" | "laid";
}

export interface LaidPan {
  readonly id: string;
  readonly side: Side;
  /** From the hook on the beam to the bottom of the dish. */
  readonly box: Box;
  /** The point on the beam it hangs from, and the middle of its dish's rim. */
  readonly hook: Point;
  readonly rim: Point;
  readonly things: readonly Placed[];
  /** The things a supposition puts on it, which are no parts: the state holds none of them. */
  readonly laid: readonly Placed[];
}

export interface LaidBalance {
  readonly id: string;
  /**
   * Counted from 1, as the scene orders the balances; the pan of the "?" one past the last; 0 for the
   * one the learner weighs on, which has no number.
   */
  readonly n: number;
  /** Whether it is the "?" a goal of a count asks. */
  readonly asked: boolean;
  /** How it hangs: the scene's tilt, or a supposition's. */
  readonly tilt: Tilt;
  readonly box: Box;
  readonly pivot: Point;
  readonly pans: readonly [LaidPan, LaidPan];
  /** The pill under its foot that shares both pans, where the learner may share them. */
  readonly share: { readonly id: string; readonly box: Box } | null;
  /** The stand, the beam, the strings and the dishes, back to front, in the stage's pixels. */
  readonly figures: readonly Drawn[];
}

/**
 * What lies on a pan, one by one: each thing as many times as its count. A pan holds no number
 * here: a scene that lays one is drawn as rows.
 */
export function panShown(
  scene: Pick<Scene, "things">,
  items: readonly Item[],
  prefix: string,
): { readonly id: string; readonly thing: string; readonly shown: Shown }[] {
  return panThings(prefix, items).map((t) => ({
    id: t.id,
    thing: t.thing,
    shown: scene.things.get(t.thing) as Look<Picture>,
  }));
}

/** A balance as the panel hangs it: the things on its pans, as the state holds them, and its tilt. */
export interface Hung {
  readonly left: readonly Item[];
  readonly right: readonly Item[];
  readonly tilt: Tilt;
  /** What is supposed off one of its pans, or put on it. */
  readonly supposed?: Supposed | undefined;
}

/** How many things a pan holds, each copy one. */
export const panCount = (balance: Pick<Hung, Side>, side: Side): number =>
  balance[side].reduce((sum, item) => sum + item.count, 0);

// A tenth of a pixel is finer than the screen shows, and keeps a path short.
const r = (value: number): number => Math.round(value * 10) / 10;

/** How one balance is laid: its beam, its pans' width, things in a line and lines. */
export interface Shape {
  readonly beam: number;
  readonly perLine: number;
  readonly lines: number;
}

/** What sets one balance apart as it is laid: its part, its number, and whether it shares. */
export interface Named {
  readonly id: string;
  readonly n: number;
  readonly asked: boolean;
  readonly shares: boolean;
  /** Whether its right dish holds a "?" and no things. */
  readonly sign: boolean;
}

/** The things a supposition puts on a pan. */
export const laidOn = (supposed: Supposed | undefined, side: Side): Item[] =>
  supposed !== undefined && "put" in supposed && supposed.on === side
    ? [{ thing: supposed.put, count: supposed.count }]
    : [];

/** The copies a supposition takes off a pan, by their parts: the last so many of the thing. */
function takenOff(
  supposed: Supposed | undefined,
  side: Side,
  held: readonly { readonly id: string; readonly thing: string }[],
): ReadonlySet<string> {
  if (supposed === undefined || "put" in supposed || supposed.from !== side) return new Set();
  const copies = held.filter((t) => t.thing === supposed.take);
  return new Set(copies.slice(-supposed.count).map((t) => t.id));
}

/** Lays one balance in its column, from its top. */
export function layBalance(
  scene: Pick<Scene, "things">,
  balance: Hung,
  named: Named,
  s: Sizes,
  shape: Shape,
  cx: number,
  top: number,
  lang: Language,
): LaidBalance {
  const { n } = named;
  const { beam, perLine, lines } = shape;
  const pan = panWidth(s, perLine);
  const arm = beam / 2 - pan / 2;
  const half = s.drop / 2;
  // Every balance keeps the room of a tipped one, so balances side by side, level or not, share
  // their pivots and their feet.
  const rise = (half * beam) / 2 / arm;
  const pivot = { x: cx, y: top + rise + s.beamWidth };
  // The things clear the beam where it slopes down over their pan, by its half width more.
  const slope = (half * pan) / 2 / arm + s.beamWidth / 2;
  const hang = lines * s.thing + (lines - 1) * s.gap + s.clear + slope;
  const footTop = pivot.y + half + hang + s.dish + s.foot.gap;
  const bottom = footTop + s.foot.height;
  const id = named.id;
  const dy = (side: Side) => {
    if (balance.tilt === "level") return 0;
    return balance.tilt === side ? half : -half;
  };
  const figures: Drawn[] = [];
  const layPan = (side: Side): LaidPan => {
    const sign = side === "left" ? -1 : 1;
    const hook = { x: cx + sign * arm, y: pivot.y + dy(side) };
    const rim = { x: hook.x, y: hook.y + hang };
    const held = panShown(scene, balance[side], `${id}-${side}`);
    const put = laidOn(balance.supposed, side);
    const shown = [...held, ...panShown(scene, put, "laid")];
    const off = takenOff(balance.supposed, side, held);
    const all = shown.map((t, i): Placed => {
      const line = Math.floor(i / perLine);
      const inLine = Math.min(perLine, shown.length - line * perLine);
      const look = i >= held.length ? "laid" : off.has(t.id) ? "off" : undefined;
      const width = inLine * s.thing + (inLine - 1) * s.gap;
      return {
        ...t,
        ...(look === undefined ? {} : { look }),
        box: {
          x: rim.x - width / 2 + (i % perLine) * (s.thing + s.gap),
          y: rim.y - (line + 1) * s.thing - line * s.gap,
          width: s.thing,
          height: s.thing,
        },
      };
    });
    const [x0, x1] = [rim.x - pan / 2, rim.x + pan / 2];
    figures.push(
      bar("string", hook.x, hook.y, x0, rim.y, s.string),
      bar("string", hook.x, hook.y, x1, rim.y, s.string),
      path(
        "dish",
        `M${r(x0)} ${r(rim.y)} Q${r(rim.x)} ${r(rim.y + 2 * s.dish)} ${r(x1)} ${r(rim.y)} Z`,
      ),
    );
    return {
      id: `${id}-${side}`,
      side,
      box: { x: x0, y: hook.y, width: pan, height: hang + s.dish },
      hook,
      rim,
      things: all.slice(0, held.length),
      laid: all.slice(held.length),
    };
  };
  const pans: [LaidPan, LaidPan] = [layPan("left"), layPan("right")];
  if (named.sign) {
    // The "?" in the right dish, as tall as two lines of things.
    const rim = pans[1].rim;
    const size = Math.min(2 * s.thing, lines * s.thing + (lines - 1) * s.gap + s.clear);
    figures.push(words("asked", rim.x, rim.y - size / 2, size, "?"));
  }
  const end = (side: Side) => (dy(side) * beam) / 2 / arm;
  let share: LaidBalance["share"] = null;
  const extra: Drawn[] = [];
  if (named.shares) {
    const o = s.option;
    const text = said(lang).share;
    const width = Math.max(o.least, 2 * o.pad + reckon(text) * o.size);
    const box = { x: cx - width / 2, y: bottom + s.foot.gap, width, height: o.height };
    share = { id: sharePart(n), box };
    extra.push(
      rect("pill share", box.x, box.y, box.width, box.height, o.height / 2),
      words("option-words share", cx, box.y + box.height / 2, o.size, text),
    );
  }
  return {
    id,
    n,
    asked: named.asked,
    tilt: balance.tilt,
    box: { x: cx - beam / 2, y: top, width: beam, height: bottom - top },
    pivot,
    pans,
    share,
    figures: [
      rect("stand", cx - s.post / 2, pivot.y, s.post, footTop - pivot.y),
      rect("stand", cx - s.foot.width / 2, footTop, s.foot.width, s.foot.height, s.foot.height / 2),
      ...(n === 0
        ? []
        : [
            words(
              "number",
              cx,
              footTop + s.foot.height / 2,
              s.number,
              named.asked ? "?" : String(n),
            ),
          ]),
      ...extra,
      ...figures,
      bar(
        "beam",
        cx - beam / 2,
        pivot.y + end("left"),
        cx + beam / 2,
        pivot.y + end("right"),
        s.beamWidth,
      ),
      circle("pivot", pivot.x, pivot.y, s.post),
    ],
  };
}
