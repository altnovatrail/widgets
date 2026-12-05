// What the drawing of line shows, worked out from the scene and the state alone: the posts, the
// gaps between neighbouring posts, the cuts, the jumper with its start, the stretch a goal asks
// posts on, the counters with the values a goal asks of them, and what each place holds where the
// line has things; and the parts the stage lays — each place, each gap and the jumper —, their IDs,
// labels, looks and boxes. Nothing here names the DOM.

import { thingAt } from "../../kinds/line/box.js";
import type { CountersOptions, Stretch } from "../../kinds/line/goals.js";
import type { Jumper } from "../../kinds/line/jump.js";
import type { Scene } from "../../kinds/line/kind.js";
import { isPlace, type Line, placesOf, type State } from "../../kinds/line/line.js";
import { lineCounters } from "../../kinds/line/posts.js";
import type { Held } from "../../kinds/line/things.js";
import {
  type Box,
  boxAround,
  JUMPER,
  type Layout,
  perch,
  placeBox,
  stretchPoints,
} from "./layout.js";
import { counterName, heldName, type Language, text } from "./text.js";

/** A counter as the widget shows it: its value, and what the goal asks of it. */
export interface Counted {
  readonly name: string;
  readonly value: number;
  /** The value the goal asks the counter to have. */
  readonly target?: number;
  /** Whether the goal asks the counter's greatest or least value. */
  readonly asks?: "max" | "min";
}

export interface Picture {
  readonly line: Line;
  /** Whether the scene lets the learner put posts, and cut. */
  readonly post: boolean;
  readonly cut: boolean;
  /** The jumper, where the scene has one: its parameters and its place now. */
  readonly jumper?: Jumper & { readonly at: number };
  readonly posts: readonly number[];
  readonly cuts: readonly number[];
  /** The gaps between neighbouring posts, each by its two posts, forward; on a ring a lone post's to itself. */
  readonly gaps: readonly (readonly [number, number])[];
  /** The stretch a goal asks a post on every place of. */
  readonly stretch?: Stretch;
  readonly counters: readonly Counted[];
  /**
   * What each place holds in the state, the first place's first — a thing by its ID, the asked
   * "?" or null, empty —; null where the line names neither things nor what its places hold.
   */
  readonly held: readonly Held[] | null;
}

/** What the widget shows of a state of a scene. */
export function picture(scene: Scene, state: State): Picture {
  const line = scene.line;
  const named = new Set(scene.operations.map(({ op }) => op.name));
  const posts = placesOf(line, state, "posts");
  const cuts = placesOf(line, state, "cuts").filter(
    (place) => line.closed || (place !== line.first && place !== line.first + line.places - 1),
  );
  const gaps: (readonly [number, number])[] = [];
  for (let i = 0; i + 1 < posts.length; i++)
    gaps.push([posts[i] as number, posts[i + 1] as number]);
  if (line.closed && posts.length > 0) gaps.push([posts.at(-1) as number, posts[0] as number]);

  const jumping = scene.operations.find(({ op }) => op.name === "jump");
  let jumper: Picture["jumper"];
  if (jumping !== undefined) {
    const options = jumping.options as Jumper;
    const at = state.at;
    jumper = { ...options, at: isPlace(line, at) ? at : options.from };
  }

  const goal = scene.goal;
  const asked = goal?.goal.name === "counters" ? (goal.options as CountersOptions) : undefined;
  const stretch = goal?.goal.name === "every" ? (goal.options as Stretch) : undefined;
  const targets = new Map(asked?.is.map(([, value, name]) => [name, value]));
  const measured = asked?.asks;

  const counters: Counted[] = [];
  const add = (name: string, value: number) =>
    counters.push({
      name,
      value,
      ...(targets.has(name) ? { target: targets.get(name) as number } : {}),
      ...(measured?.name === name ? { asks: measured.key } : {}),
    });
  // The line's own counters where the line has posts or may get them, or the goal names one.
  const ownNamed = Object.keys(lineCounters).some((n) => targets.has(n) || measured?.name === n);
  if (named.has("post") || line.posts.length > 0 || stretch !== undefined || ownNamed) {
    for (const [name, counter] of Object.entries(lineCounters))
      add(name, counter.value(line, undefined, state));
  }
  for (const { op, options } of scene.operations) {
    for (const [name, counter] of Object.entries(op.counters ?? {}))
      add(name, counter.value(line, options, state));
  }

  return {
    line,
    post: named.has("post"),
    cut: named.has("cut"),
    ...(jumper === undefined ? {} : { jumper }),
    posts,
    cuts,
    gaps,
    ...(stretch === undefined ? {} : { stretch }),
    counters,
    held:
      line.things.size === 0 && line.holds === null
        ? null
        : Array.from({ length: line.places }, (_, i) => thingAt(line, state, line.first + i)),
  };
}

/** The index of a place among the line's, by its number. */
export const indexOf = (line: Line, place: number): number => place - line.first;

/** A part the stage lays: its ID, its label, what it shows, and its box on the stage. */
export interface StagePart {
  readonly id: string;
  readonly label: string;
  readonly look: string;
  readonly box: Box;
}

/** The ID of the gap between two posts. */
export const gapId = (gap: readonly [number, number]): string => `${gap[0]}-${gap[1]}`;

/** A place's label: its number, and what stands on it — its thing, the "?" or empty, a post, a cut. */
export function placeLabel(shown: Picture, place: number, lang: Language): string {
  const said = text(lang);
  const held = shown.held;
  const what = [
    ...(held === null
      ? []
      : [heldName(held[indexOf(shown.line, place)] ?? null, shown.line.things, lang)]),
    ...(shown.posts.includes(place) ? [said.post] : []),
    ...(shown.cuts.includes(place) ? [said.cutAt] : []),
    ...(shown.jumper?.from === place ? [said.start] : []),
  ];
  return what.length === 0 ? said.place(place) : `${said.place(place)}: ${what.join(", ")}`;
}

/** What a place shows, as text: a part changed where it differs. */
function placeLook(shown: Picture, place: number): string {
  const shows = [
    shown.posts.includes(place) ? "post" : "",
    shown.cuts.includes(place) ? "cut" : "",
  ];
  return shows.filter((what) => what !== "").join(" ");
}

/** The parts the stage lays: each place, each gap between posts and the jumper, by their stage boxes. */
export function stageParts(shown: Picture, l: Layout, lang: Language): StagePart[] {
  const said = text(lang);
  const line = shown.line;
  const parts: StagePart[] = l.spots.map((spot, i) => ({
    id: String(spot.number),
    label: placeLabel(shown, spot.number, lang),
    look: placeLook(shown, spot.number),
    box: placeBox(l, i),
  }));
  for (const gap of shown.gaps) {
    parts.push({
      id: gapId(gap),
      label: said.gap(gap[0], gap[1]),
      look: "",
      box: boxAround(stretchPoints(l, indexOf(line, gap[0]), indexOf(line, gap[1])), 8),
    });
  }
  if (shown.jumper !== undefined) {
    const at = perch(l, indexOf(line, shown.jumper.at));
    const r = JUMPER.radius + 4;
    parts.push({
      id: "jumper",
      label: said.jumper(shown.jumper.at),
      look: String(shown.jumper.at),
      box: { x: at.x - r, y: at.y - r, width: 2 * r, height: 2 * r },
    });
  }
  return parts;
}

/** A counter's label and what it shows: its name, its value, and what the goal asks of it. */
export function counterText(
  counted: Counted,
  lang: Language,
): { readonly name: string; readonly value: string; readonly asked: string } {
  const said = text(lang);
  const asked =
    counted.target !== undefined
      ? `→ ${counted.target}`
      : counted.asks === "max"
        ? said.most
        : counted.asks === "min"
          ? said.least
          : "";
  return { name: counterName(counted.name, lang), value: String(counted.value), asked };
}

/** The moves of a picture's jumper, forward and, where the scene allows it, back. */
export function jumps(shown: Picture): readonly ("forward" | "back")[] {
  if (shown.jumper === undefined) return [];
  return shown.jumper.back ? ["forward", "back"] : ["forward"];
}
