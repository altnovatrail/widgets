// What the panel of a beam at the mean of all shows, worked out with no DOM: its figures back to
// front, every part with its label and what it shows of the state, and the solver's showings — the
// distances, and the groups or the mean that answer, on a level beam, in the solver's colour.
// Nothing on the panel says that a distance written is a wrong one: the beam alone answers.
import { type Both, type End, ends, type LeverGoal } from "../../kinds/balance/lever.js";
import { type LeverScene, shownGroups } from "../../kinds/balance/leverKind.js";
import {
  BEAM,
  distancePart,
  groupPart,
  laysDistances,
  PIVOT,
  sizePart,
  TOTAL,
  turningPart,
} from "../../kinds/balance/leverParts.js";
import { reckon } from "../cards/picture.js";
import type { Box, Point } from "../frame.js";
import { bar, type Drawn, path, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import type { LaidLever, LeverNow } from "./leverLayout.js";
import {
  allText,
  distanceText,
  leverWords,
  meanText,
  sizeText,
  stepFace,
  stepLabel,
  totalText,
  turningText,
} from "./leverText.js";
import type { Language } from "./text.js";

/** A figure of the panel; a text of the scene's own names the room the panel keeps it to. */
export type LeverFigure = Drawn & { readonly room?: number };

/** What the solver shows in place of the learner's: each where the showing gives it. */
export interface LeverTold {
  readonly groups?: Both;
  readonly distances?: Both;
  readonly pivot?: number;
}

/** What the panel shows with the solver's showing over it. */
export function toldNow(now: LeverNow, told: LeverTold): LeverNow {
  return {
    sizes: told.groups ?? now.sizes,
    distances: told.distances ?? now.distances,
    pivot: told.pivot ?? now.pivot,
    named: now.named || told.pivot !== undefined,
  };
}

/** A line of text at the middle of a box, its type smaller where it would pass the box. */
function line(look: string, box: Box, size: number, text: string): LeverFigure {
  const type = Math.min(size, box.width / reckon(text));
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  return { ...words(look, at.x, at.y, type, text), room: box.width };
}

/** The least type a child reads on a phone. */
const LEAST_TYPE = 9;

/** The room beside a text within its block, chip or button. */
const INSET = 4;
const within = (box: Box): Box => ({ ...box, x: box.x + INSET, width: box.width - 2 * INSET });

/** A group's block on its post: its name, its mean, and how many are in it or a "?". */
function blockFigures(
  { lever: l }: LeverScene,
  laid: LaidLever,
  end: End,
  told: boolean,
  lang: Language,
): LeverFigure[] {
  const { sizes: s, now } = laid;
  const box = laid.blocks[end];
  const foot = laid.beam.ends[end];
  const inside = within(box);
  const room = (y: number, height: number): Box => ({ ...inside, y, height });
  const name = s.name * 1.25;
  const mean = s.mean * 1.25;
  const top = box.y + INSET;
  const rest = top + name + mean;
  const count = sizeText(now.sizes[end], l);
  return [
    rect(`post ${end}`, foot.x - s.thick / 2, box.y + box.height - 1, s.thick, s.block.post + 1),
    rect(`group ${end}`, box.x, box.y, box.width, box.height, s.thick),
    line("group-name", room(top, name), s.name, l.groups[end].name),
    line("group-mean", room(top + name, mean), s.mean, meanText(l.groups[end].mean, l, lang)),
    line(
      `group-size${told ? " told" : ""}`,
      room(rest, box.y + box.height - INSET / 2 - rest),
      s.count,
      count,
    ),
  ];
}

/** The point of the leaning beam at an x. */
function onBeam({ beam }: LaidLever, x: number): Point {
  const { left, right } = beam.ends;
  return { x, y: left.y + ((right.y - left.y) * (x - left.x)) / (right.x - left.x) };
}

/** The pivot on the ground, the beam's two arms, each its group's, and the marks of a unit on them. */
function beamFigures(laid: LaidLever): LeverFigure[] {
  const { beam, sizes: s } = laid;
  const { pivot, ends: at } = beam;
  const top = pivot.y + s.thick / 2;
  const half = s.pivot * 0.6;
  return [
    path(
      "stand",
      `M${pivot.x} ${top} L${pivot.x + half} ${top + s.pivot} L${pivot.x - half} ${top + s.pivot} Z`,
    ),
    ...ends.map((end) => bar(`arm ${end}`, at[end].x, at[end].y, pivot.x, pivot.y, s.thick)),
    ...laid.units.map((x) => {
      const p = onBeam(laid, x);
      return rect("unit", x - 0.75, p.y - s.thick / 2, 1.5, s.thick);
    }),
  ];
}

/** The mean of all under the pivot, kept within the panel. */
function allFigure({ lever: l }: LeverScene, laid: LaidLever, told: boolean, lang: Language) {
  const { all, now, beam, sizes: s } = laid;
  const text = allText(now.named ? now.pivot : null, l, lang);
  const wide = Math.min(all.width, reckon(text) * s.all.size);
  const x = Math.min(Math.max(beam.pivot.x - wide / 2, all.x), all.x + all.width - wide);
  return line(`all-mean${told ? " told" : ""}`, { ...all, x, width: wide }, s.all.size, text);
}

/** The type of what the two sides turn the beam by, one for both. */
function turningType({ now, sizes: s }: LaidLever): number {
  const wide = ends.map((end) => reckon(turningText(now.sizes[end], now.distances[end])));
  return Math.min(s.turning.size, s.turning.width / Math.max(...wide));
}

/** The distance of a side and what the side turns the beam by, where they are laid. */
function sideFigures(
  { lever: l }: LeverScene,
  laid: LaidLever,
  end: End,
  told: LeverTold,
  lang: Language,
): LeverFigure[] {
  const { now, sizes: s } = laid;
  const [chip, turning] = [laid.chips[end], laid.turnings[end]];
  const written = now.distances[end];
  const empty = written === null ? " empty" : "";
  const look = told.distances === undefined ? "" : " told";
  const product = told.distances === undefined && told.groups === undefined ? "" : " told";
  const plain = l.tells ? " plain" : "";
  return [
    ...(chip === null
      ? []
      : [
          rect(`chip${plain}${empty}`, chip.x, chip.y, chip.width, chip.height, chip.height / 2),
          line(
            `chip-words${empty}${look}`,
            within(chip),
            s.chip.size,
            distanceText(written, end, lang),
          ),
        ]),
    ...(turning === null
      ? []
      : [
          line(
            `turning${product}`,
            turning,
            turningType(laid),
            turningText(now.sizes[end], written),
          ),
        ]),
  ];
}

/** Whether one group alone grows, so that the buttons add to it and take from it. */
const growsOne = ({ lever: l }: LeverScene): boolean => l.plays.has("shift") && l.total === null;

/** What stands between the buttons: how many are in all, or the name of the group they change. */
function betweenText(scene: LeverScene, lang: Language): string {
  const { lever: l } = scene;
  if (l.total !== null) return totalText(l.total, l, lang);
  return l.groups[ends.find((end) => l.groups[end].count === null) as End].name;
}

/** What stands between the buttons; a name too long to be read there goes, as its block has it too. */
function betweenFigures(
  scene: LeverScene,
  box: Box,
  size: number,
  lang: Language,
): readonly LeverFigure[] {
  const text = betweenText(scene, lang);
  if (scene.lever.total !== null) return [line("in-all", box, size, text)];
  return box.width < LEAST_TYPE * reckon(text) ? [] : [line("in-all halve", box, size, text)];
}

/** Every figure of the panel, back to front, with what the solver shows in its colour. */
export function leverFigures(
  scene: LeverScene,
  laid: LaidLever,
  lang: Language,
  told: LeverTold = {},
): LeverFigure[] {
  const { sizes: s, steps, numbers, total, hair } = laid;
  const button = (box: Box, text: string, off: boolean): LeverFigure[] => {
    const look = off ? " off" : "";
    return [
      rect(`button${look}`, box.x, box.y, box.width, box.height, box.height / 2),
      line(`button-face${look}`, within(box), s.button.size, text),
    ];
  };
  return [
    ...beamFigures(laid),
    ...ends.flatMap((end) => blockFigures(scene, laid, end, told.groups !== undefined, lang)),
    allFigure(scene, laid, told.pivot !== undefined, lang),
    ...ends.flatMap((end) => sideFigures(scene, laid, end, told, lang)),
    ...(total === null ? [] : betweenFigures(scene, total, s.button.total, lang)),
    ...steps.flatMap(({ box, to, by, lit }) =>
      button(box, stepFace(to, by, growsOne(scene)), !lit),
    ),
    ...(hair === null ? [] : [rect("hair halve", hair.x, hair.y, hair.width, hair.height)]),
    ...numbers.flatMap(({ box, n }) => button(box, String(n), false)),
  ];
}

const around = (boxes: readonly Box[]): Box => {
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  const right = Math.max(...boxes.map((b) => b.x + b.width));
  const bottom = Math.max(...boxes.map((b) => b.y + b.height));
  return { x, y, width: right - x, height: bottom - y };
};

/** Every part of a beam in its order, with its label, what it shows of the state, and its box. */
export function leverShownParts(
  scene: LeverScene,
  laid: LaidLever,
  lang: Language,
  chosen: End | null,
): StagePart[] {
  const { lever: l } = scene;
  const { now, beam, sizes: s, blocks } = laid;
  const w = leverWords(lang);
  const named = (end: End, of: string) => `${l.groups[end].name}, ${of}`;
  const size = (end: End): Box => {
    const [box, height] = [blocks[end], s.count * 1.25];
    return { ...box, y: box.y + box.height - height, height };
  };
  const half = s.pivot * 0.6;
  const shownSize = (end: End) => now.sizes[end] !== null;
  return [
    ...ends.map((end) => ({
      id: groupPart(end),
      label: `${w.group[end]}: ${l.groups[end].name}, ${meanText(l.groups[end].mean, l, lang)}`,
      look: "",
      box: blocks[end],
    })),
    ...ends
      .filter((end) => !laid.hidden.includes(sizePart(end)))
      .map((end) => ({
        id: sizePart(end),
        label: named(end, w.size),
        look: shownSize(end) ? sizeText(now.sizes[end], l) : w.unknown,
        box: size(end),
      })),
    {
      id: BEAM,
      label: w.beam,
      look: ends.every(shownSize) ? w.tilts[beam.tilt] : "",
      box: around(
        ends.map((end) => ({
          x: beam.ends[end].x - s.thick / 2,
          y: beam.ends[end].y - s.thick / 2,
          width: s.thick,
          height: s.thick,
        })),
      ),
    },
    {
      id: PIVOT,
      label: w.pivot,
      look: allText(now.named ? now.pivot : null, l, lang),
      box: {
        x: beam.pivot.x - half,
        y: beam.pivot.y + s.thick / 2,
        width: 2 * half,
        height: s.pivot,
      },
    },
    ...(laysDistances(l) ? ends : []).flatMap((end) => {
      const box = laid.chips[end];
      const text = distanceText(now.distances[end], end, lang);
      const look = now.distances[end] === null ? w.unknown : text;
      const shown = chosen === end ? `${look}, ${w.chosen}` : look;
      return box === null
        ? []
        : [{ id: distancePart(end), label: named(end, w.distance), look: shown, box }];
    }),
    ...(laysDistances(l) ? ends : []).flatMap((end) => {
      const box = laid.turnings[end];
      const look = turningText(now.sizes[end], now.distances[end]);
      return box === null
        ? []
        : [{ id: turningPart(end), label: named(end, w.turning), look, box }];
    }),
    ...(l.total === null || laid.total === null
      ? []
      : [{ id: TOTAL, label: w.total, look: totalText(l.total, l, lang), box: laid.total }]),
    ...laid.steps.map(({ id, box, to, by, lit }) => ({
      id,
      label: stepLabel(to, by, growsOne(scene), lang),
      look: lit ? "" : w.notNow,
      box,
    })),
    ...laid.numbers.map(({ id, n, box }) => ({ id, label: String(n), look: "", box })),
  ];
}

/** What the solver tells of a beam: both distances, as a reader takes them off the means. */
export const distancesTold = ({ lever: l }: LeverScene): LeverTold | "no-values" =>
  laysDistances(l) ? { distances: l.distances } : "no-values";

/**
 * The answer of a beam's goal: the distances, the mean with the beam level on it, or the groups that
 * level it, those there are or, where nothing tells how many, the fewest, with the distances where the
 * learner writes them, since a wrong one beside the groups would make a wrong product.
 */
export function answerTold({ lever: l, goal }: LeverScene): LeverTold | "no-goal" {
  if (goal === null) return "no-goal";
  const asked = goal as LeverGoal;
  if ("distances" in asked) return { distances: l.distances };
  if ("mean" in asked) return { pivot: l.mean };
  const groups = shownGroups(l);
  return l.plays.has("distance") ? { groups, distances: l.distances } : { groups };
}
