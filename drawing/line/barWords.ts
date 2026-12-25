// What the bar of line says of a tap, and the words it keeps room for from the start, worked out with
// no DOM: a line that came only once a tap had something to say would lay the stage lower under the
// finger, on a phone's panel, where the words take a row of their own under the buttons. The room is
// the scene's alone, whatever the state and whatever a lesson's step hides, so no move changes it.
import { toFill } from "../../kinds/line/box.js";
import type { Scene } from "../../kinds/line/kind.js";
import { ASKED, UNTOLD } from "../../kinds/line/things.js";
import { canChange, chosenName, plays } from "./change.js";
import type { Tapped } from "./gesture.js";
import { nameOf } from "./layout.js";
import { barUnder, gearName, type Picture, picture, placeLabel } from "./picture.js";
import { type Language, refusal, text } from "./text.js";
import { wordsWidth } from "./words.js";

/** What the bar says of a name chosen to change: the name, and what a tap may do next. */
const nameSaid = (shown: Picture, name: string, lang: Language): string =>
  text(lang).nameChosen(nameOf(shown.line.things.get(name)) ?? name, canChange(shown));

/**
 * What the bar says of a tap or Enter that chose a place, a gear or a name, "" where it let one go;
 * undefined where it chose nothing and the bar keeps its words.
 */
export function pickedSaid(
  shown: Picture,
  picked: number | null | undefined,
  lang: Language,
): string | undefined {
  // The bar under a row joined in pairs says nothing of a card chosen, whose ring shows it: words that
  // came and went there would grow the panel at every tap.
  if (picked === undefined || shown.pair) return undefined;
  if (picked === null) return "";
  const said = text(lang);
  if (shown.gears !== null) {
    return said.gearChosen(gearName(shown.gears, shown.line.first, picked, lang));
  }
  const name = chosenName(shown, picked);
  if (name !== undefined) return nameSaid(shown, name, lang);
  return said.picked(placeLabel(shown, picked, lang));
}

/** What the bar says of a tap that needs a place or a gear chosen first. */
export const firstSaid = (shown: Picture, lang: Language): string =>
  shown.gears === null ? text(lang).pickFirst : text(lang).gearFirst;

/** What the bar says of a tap the bar is to say more of than its move; undefined for any other. */
export function tapSaid(shown: Picture, meant: Tapped, lang: Language): string | undefined {
  return meant.pickFirst ? firstSaid(shown, lang) : pickedSaid(shown, meant.picked, lang);
}

/** What the bar says of a move the rules refused, by their code, on the line the picture shows. */
export const refusedSaid = (shown: Picture | undefined, reason: string, lang: Language): string =>
  refusal(reason, lang, (shown?.gears ?? null) !== null ? "gears" : (shown?.line.body ?? null));

/** The widest of words, as the reckoning of a face has it. */
const widest = (all: readonly string[]): readonly string[] =>
  all.length === 0
    ? []
    : [all.reduce((best, now) => (wordsWidth(now, 1) > wordsWidth(best, 1) ? now : best))];

/**
 * The words of a place chosen, each thing it may hold named at the place that says it widest, with
 * the post, the cut or the cross a tap may put there too. The places are those a tap chooses: to
 * fill, or, on a queue, to join on.
 */
function pickedRoom(shown: Picture, places: readonly number[], lang: Language): string[] {
  const holds = shown.queue !== null ? [null] : [null, ASKED, ...shown.line.box];
  return holds.flatMap((held) => {
    if (held === UNTOLD) return [];
    const holding = {
      ...shown,
      held: Array.from({ length: shown.line.places }, () => held),
      posts: shown.post ? places : shown.posts,
      cuts: shown.cut ? places : shown.cuts,
      out: shown.cross ? places : shown.out,
    };
    return widest(places.map((place) => text(lang).picked(placeLabel(holding, place, lang))));
  });
}

/** The codes the rules may refuse a tap's move with, by what the scene plays. */
function refusals(shown: Picture): readonly string[] {
  const box = shown.line.box;
  if (shown.gears !== null) return shown.turn ? ["given"] : [];
  if (shown.queue !== null) {
    return [
      ...(plays(shown, "passes") ? ["first"] : []),
      ...(box.length === 0 || shown.choose
        ? []
        : [plays(shown, "joins") ? "full" : "no-form", "in-queue", "not-a-name"]),
    ];
  }
  return [
    ...(shown.post ? ["taken"] : []),
    ...(shown.cut ? ["end", "cut"] : []),
    ...(shown.jumper === undefined ? [] : ["off-line"]),
    ...(shown.fill && box.includes(UNTOLD) ? ["untold"] : []),
  ];
}

/**
 * The words the bar over the stage keeps room for: everything a tap on the scene may bring. None
 * where the bar lies under the stage, or where its line stands under a log a finger saws, which
 * keeps a room of its own.
 */
export function barRoom(scene: Scene, lang: Language): readonly string[] {
  const shown = picture(scene, {});
  if (barUnder(shown) || (shown.line.body !== null && shown.cut)) return [];
  const said = text(lang);
  const places = Array.from({ length: shown.line.places }, (_, i) => shown.line.first + i);
  const words = refusals(shown).map((reason) => refusedSaid(shown, reason, lang));
  if (shown.gears !== null) {
    if (shown.turn) {
      const gears = shown.gears;
      const names = places.map((place) => gearName(gears, shown.line.first, place, lang));
      words.push(...widest(names.map(said.gearChosen)), said.gearFirst);
    }
  } else if (shown.queue !== null) {
    const can = canChange(shown);
    if (can.passes || can.swaps || can.leaves) {
      words.push(...widest([...shown.line.things.keys()].map((id) => nameSaid(shown, id, lang))));
    }
    if (plays(shown, "joins")) words.push(...pickedRoom(shown, places, lang));
    if (plays(shown, "joins") && !shown.choose) words.push(said.pickFirst);
    // Names beside a queue that none of them joins and no tap chooses are those a lesson's step
    // before filled its places with: the room is that line's too, so that the stage stands still as
    // the lesson goes on from the one to the other.
    if (shown.line.box.length > 0 && !plays(shown, "joins") && !shown.choose) {
      words.push(...pickedRoom({ ...shown, queue: null }, places, lang), said.pickFirst);
    }
  } else if (shown.fill) {
    const open = places.filter((place) => toFill(shown.line, place));
    words.push(...pickedRoom(shown, open, lang), ...(shown.choose ? [] : [said.pickFirst]));
  }
  if (shown.cut && shown.post) words.push(said.cutHow);
  return [...new Set(words)];
}
