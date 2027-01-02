// What the panel of a store that is refilled of bars draws and says at a state, worked out with no
// DOM: the figures back to front — each story's pieces, what came in under strokes, the line down two
// stores that are one, the last takers with those set apart, the store by days, and under a time
// supposed what is taken beside what there is, the difference ringed —, the counts, the number asked
// and the options; every part it reports with its label and its look; and the panel the drawing plays.
import { optionPart } from "../../kinds/bars/parts.js";
import { ASKED_PART } from "../../kinds/bars/ratioParts.js";
import type { StoreMove, StoreScene, StoreState } from "../../kinds/bars/store.js";
import {
  APART_PARTS,
  GROWTH_PARTS,
  LAST_PART,
  storePart,
  storeParts,
  storyPart,
  takenPart,
} from "../../kinds/bars/storeParts.js";
import { type Drawn, path, words } from "../line/shapes.js";
import type { Language } from "../line/text.js";
import type { StagePart } from "../panel.js";
import { askFigures, askPart, counterFigures } from "./counter.js";
import { counterParts, laidFigure, numberIn } from "./laidNumbers.js";
import {
  boxed,
  type Figure,
  lineFigure,
  looked,
  type ModePanel,
  type ModeShowing,
  pillFigures,
  pillParts,
  plain,
} from "./modePanel.js";
import { PERCENT_SIZES } from "./percent.js";
import { optionLooks } from "./percentText.js";
import { hatch } from "./ratioShown.js";
import {
  type LaidLast,
  type LaidPieces,
  type LaidStory,
  type StoreLayout,
  storeLayout,
  storeTargets,
} from "./store.js";
import {
  apartLook,
  countSays,
  evenLook,
  storeLabel,
  storeRefusal,
  storeRefusals,
  storeSaid,
  storyLabel,
  takenLabel,
  triedLook,
} from "./storeText.js";

/** A strip of pieces: the store, what came in under strokes, the ends of the days, its edge. */
function pieceFigures({ box, store, came, days }: LaidPieces): Drawn[] {
  const ends = days.map((x) => `M${x} ${box.y} v${box.height}`).join(" ");
  return [
    boxed("strip-unit", store),
    ...(came === null ? [] : [boxed("strip-more", came), hatch(came)]),
    ...(ends === "" ? [] : [path("unit-line", ends)]),
    boxed("strip-edge", box),
  ];
}

function storyFigures({ title, pieces, taken, store }: LaidStory, face: number): Figure[] {
  return [
    lineFigure("row-words", title),
    ...pieceFigures(pieces).map(plain),
    ...(store === null ? [] : numberIn("strip-number", store.box, String(store.n), face)),
    ...(taken === null ? [] : [plain(laidFigure(taken))]),
  ];
}

/** The last story: its takers, or what they take in a time supposed, over what there is. */
function lastFigures({ tokens, pieces, place, tried }: LaidLast): Drawn[] {
  return [
    ...tokens.flatMap(({ box, apart }) => [
      boxed(apart ? "strip-more" : "strip-unit", box, 3),
      ...(apart ? [hatch(box)] : []),
    ]),
    ...(pieces === null ? [boxed("strip-gone", place)] : pieceFigures(pieces)),
    ...(tried === null
      ? []
      : [
          boxed("strip-unit yellow", tried.taken),
          ...tried.numbers.map((number) => laidFigure(number)),
          ...(tried.broken === null ? [] : [boxed("strip-broken", tried.broken)]),
        ]),
  ];
}

/** The whole panel's figures, back to front, with the answer the tutor shows. */
export function storeFigures(
  l: StoreLayout,
  scene: StoreScene,
  showing: ModeShowing | undefined,
): Figure[] {
  const s = PERCENT_SIZES[l.device];
  const { even, growth, last, apart, asked } = l;
  const ownTitle = asked !== null && scene.goal === "days";
  const tried = last?.tried ?? null;
  return [
    ...l.told.flatMap(({ words: said, number }) => [
      lineFigure("row-words", said),
      plain(laidFigure(number)),
    ]),
    ...l.stories.flatMap((story) => storyFigures(story, s.face)),
    ...(even === null
      ? []
      : even.runs.map(([from, to]) => plain(path("plan-even", `M${even.x} ${from} V${to}`)))),
    ...(growth === null ? [] : counterFigures(growth, s)),
    ...(last === null
      ? []
      : [
          ...(ownTitle ? [] : [lineFigure("row-words", last.title)]),
          ...lastFigures(last).map(plain),
        ]),
    ...(tried === null || tried.takes === tried.there || last === null
      ? []
      : [
          plain(
            words(
              "plan-apart",
              l.width - s.edge - s.line.number - 2,
              last.title.y,
              s.line.number,
              String(Math.abs(tried.takes - tried.there)),
            ),
          ),
        ]),
    ...(apart === null ? [] : counterFigures(apart, s)),
    ...(asked === null ? [] : askFigures(asked, showing)),
    ...pillFigures(l.options, l.chosen).map(plain),
  ];
}

/** What the last story shows: the time supposed and what it leaves, or who takes what. */
function lastLook({ tried, tokens }: LaidLast, lang: Language): string {
  if (tried !== null) return triedLook(tried.takes, tried.there, lang);
  const apart = tokens.filter((one) => one.apart).length;
  return apart === 0 ? "" : apartLook(apart, tokens.length - apart, lang);
}

/** Every part the panel shows, in the kind's order, with its label and what it shows. */
export function storeReported(
  l: StoreLayout,
  _scene: StoreScene,
  showing: ModeShowing | undefined,
  lang: Language,
): StagePart[] {
  const { growth, last, apart, asked, even } = l;
  const compared = l.stories.length > 1 && l.stories.some(({ pieces }) => pieces.came !== null);
  return [
    ...l.stories.flatMap(({ at, title, taken, store, box }): StagePart[] => [
      {
        id: storyPart(at),
        label: storyLabel(at, title.text, lang),
        look: looked(compared && evenLook(even !== null, lang)),
        box,
      },
      ...(taken === null
        ? []
        : [{ id: takenPart(at), label: takenLabel(at, lang), look: taken.text, box: taken.box }]),
      ...(store === null
        ? []
        : [
            {
              id: storePart(at),
              label: storeLabel(at, lang),
              look: String(store.n),
              box: store.box,
            },
          ]),
    ]),
    ...(last === null
      ? []
      : [{ id: LAST_PART, label: last.title.text, look: lastLook(last, lang), box: last.box }]),
    ...(growth === null ? [] : counterParts(growth, countSays("growth", lang), GROWTH_PARTS[1])),
    ...(apart === null ? [] : counterParts(apart, countSays("apart", lang), APART_PARTS[1])),
    ...(asked === null ? [] : [askPart(ASKED_PART, asked, showing, lang)]),
    ...pillParts(l.options, l.chosen, showing, optionLooks(lang)),
  ];
}

/** The parts a move's tap lands on; none, for a time supposed, which no tap makes. */
function tapped(move: StoreMove): readonly string[] {
  if ("growth" in move) return [GROWTH_PARTS[move.growth > 0 ? 2 : 0]];
  if ("takers" in move) return [APART_PARTS[move.takers > 0 ? 2 : 0]];
  return "choose" in move ? [optionPart(move.choose)] : [];
}

/** The panel of a scene of a store that is refilled, as the drawing of a mode plays it. */
export const storePanel: ModePanel<
  StoreScene,
  StoreState,
  StoreMove,
  StoreLayout & { readonly scene: StoreScene }
> = {
  layout: (scene, ...rest) => ({ ...storeLayout(scene, ...rest), scene }),
  reported: storeReported,
  targets: storeTargets,
  figures: (l, showing) => storeFigures(l, l.scene, showing),
  tapped,
  // What comes in says whether the two stores are one; those set apart, how many there are.
  echoed: ({ id, move }, l) => {
    if (move !== null && "growth" in move) return l.stories.length > 0 ? storyPart(1) : id;
    return move !== null && "takers" in move ? LAST_PART : id;
  },
  buttons: (scene) => storeParts(scene, []).flatMap(({ of, id }) => (of === "button" ? [id] : [])),
  said: storeSaid,
  refusals: storeRefusals,
  refusal: storeRefusal,
};
