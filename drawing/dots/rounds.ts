// Half circles on the panel of dots, on a figure of squared paper or on a line: each picture is
// laid, drawn, tapped and told by its own module, and the panel asks them here by one name.
import type { Scene } from "../../kinds/dots/kind.js";
import type { Device } from "../cards/picture.js";
import type { Drawn } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { layArcs } from "./arcsLay.js";
import { arcsFigures, arcsParts, arcsShown, arcsTargets, arcsTold } from "./arcsShown.js";
import type { Target } from "./gesture.js";
import { layHalves } from "./halvesLay.js";
import {
  halvesFigures,
  halvesParts,
  halvesShown,
  halvesTargets,
  halvesTold,
} from "./halvesShown.js";
import type { LaidItem } from "./layout.js";
import type { LaidRounds, RoundsHeld } from "./roundsForm.js";
import { misfitCode } from "./roundsText.js";
import { type Language, said } from "./text.js";

/** The picture of half circles of a scene from a height down; null on any other scene. */
export function layRounds(
  scene: Scene,
  on: Device,
  edge: number,
  width: number,
  top: number,
  hosted: boolean,
): LaidRounds | null {
  const { rounds } = scene;
  if (rounds === null) return null;
  return rounds.of === "arcs"
    ? layArcs(rounds, scene, on, edge, width, top)
    : layHalves(rounds, scene, on, edge, width, top, hosted);
}

export const roundsFigures = (laid: LaidRounds, held: RoundsHeld): Drawn[] =>
  laid.of === "arcs" ? arcsFigures(laid, held) : halvesFigures(laid, held);

export const roundsParts = (laid: LaidRounds, held: RoundsHeld, lang: Language): StagePart[] =>
  laid.of === "arcs" ? arcsParts(laid, held, lang) : halvesParts(laid, held, lang);

/** What the tutor's showing lays over the picture: the answer, or the next move alone. */
export const roundsShown = (laid: LaidRounds, held: RoundsHeld, next: boolean): Drawn[] =>
  laid.of === "arcs" ? arcsShown(laid, held, next) : halvesShown(laid, held, next);

export const roundsTold = (
  laid: LaidRounds,
  held: RoundsHeld,
  next: boolean,
  lang: Language,
): [string, string][] => {
  const { answer } = said(lang);
  return laid.of === "arcs"
    ? arcsTold(laid, held, next, answer, lang)
    : halvesTold(laid, held, next, answer, lang);
};

/**
 * What a finger taps of the picture, and, where a tap on the row writes a length, the row's
 * numbers.
 */
export const roundsTargets = (
  laid: LaidRounds,
  held: RoundsHeld,
  items: readonly LaidItem[],
): Target[] => (laid.of === "arcs" ? arcsTargets(laid, held) : halvesTargets(laid, held, items));

/** Every reason the panel may say of a tap on the picture, whatever the state. */
export function roundsReasons(laid: LaidRounds | null | undefined): string[] {
  if (laid === null || laid === undefined) return [];
  if (laid.of === "arcs") {
    if (!laid.taps.has("fit")) return [];
    const { bulges, hollows } = laid.arcs;
    const pairs = bulges.flatMap(({ radius: a }) =>
      hollows
        .filter(({ radius: b }) => a.num !== b.num)
        .map(({ radius: b }) => misfitCode(a.num, b.num)),
    );
    return ["filled-already", ...new Set(pairs)];
  }
  return [
    ...(laid.buttons.length > 0 ? ["dot-first", "past-dot", "line-end"] : []),
    ...(laid.taps.has("arc") ? ["arc-first", "known-arc", "half-pi"] : []),
  ];
}
