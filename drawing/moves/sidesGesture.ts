// What a tap means on a river and on a row of things turned over, with no DOM. A tap on a rider at
// the boat's bank seats it, and one on a rider aboard lets it out; a tap on a thing chooses it or
// lets it go; and the button under them makes the move of all those chosen at once. A tap that can
// choose nobody — a rider on the other bank, one more than the boat has seats for or than a move
// turns — leaves those chosen as they are and says why. So does a move the rules refuse: the child
// changes who goes and does not choose everybody anew.
import { type Aboard, type Rider, seatsTaken } from "../../kinds/moves/boat.js";
import type { Move } from "../../kinds/moves/kind.js";
import { CROSS, ridersOf, TURN, wayPart } from "../../kinds/moves/parts.js";
import type { BoatScene, ThingsScene } from "../../kinds/moves/scene.js";
import type { Over } from "./items.js";
import type { Seen } from "./rows.js";
import { moveOf, type SidesScene, type Stage } from "./sides.js";
import { placeParts, placesOf, stageNow } from "./sidesShown.js";
import { chosenSaid, exactlySaid, hasRoom, vesselSaid } from "./sidesText.js";
import type { Language } from "./text.js";

/** What a tap does: makes a move, those it takes by their places; or chooses parts. */
export type SidesAct =
  | { readonly move: Move; readonly took: readonly number[] }
  | { readonly choose: readonly string[]; readonly says: string };

function seat(
  scene: BoatScene,
  stage: Stage,
  place: number,
  chosen: readonly string[],
  lang: Language,
): SidesAct {
  const w = vesselSaid(scene.boat, lang);
  const id = placeParts(scene)[place] as string;
  if (stage.sides[place] !== (stage.boat === "far")) return { choose: chosen, says: w.elsewhere };
  const aboard = (moveOf(scene, stage, placesOf(scene, chosen)) as { cross: Aboard }).cross;
  const rider = scene.boat.riders[ridersOf(scene)[place]?.sort as number] as Rider;
  if (!hasRoom(scene.boat, aboard, rider)) return { choose: chosen, says: w.noRoom };
  const full = seatsTaken(scene.boat, aboard) + rider.takes === scene.boat.seats;
  return { choose: [...chosen, id], says: full || chosen.length === 0 ? w.seated : "" };
}

function pick(
  scene: ThingsScene,
  part: string,
  chosen: readonly string[],
  lang: Language,
): SidesAct {
  if (chosen.length >= scene.things.turn) {
    return { choose: chosen, says: exactlySaid(scene, lang) };
  }
  const now = [...chosen, part];
  return { choose: now, says: chosenSaid(scene, now.length, lang) };
}

/** What a tap on a part does with those chosen before it. */
export function sidesAct(
  scene: SidesScene,
  seen: Seen,
  part: string,
  over: Pick<Over, "picks" | "chosen">,
  lang: Language,
): SidesAct {
  const way = scene.ways?.find(({ id }) => wayPart(id) === part);
  if (way !== undefined) return { move: { lay: way.id }, took: [] };
  const { chosen = [] } = over;
  const stage = stageNow(scene, seen, over);
  if (part === CROSS || part === TURN) {
    const took = placesOf(scene, chosen);
    return { move: moveOf(scene, stage, took), took };
  }
  if (chosen.includes(part)) {
    const left = chosen.filter((id) => id !== part);
    const says = scene.mode === "things" && left.length > 0;
    return { choose: left, says: says ? chosenSaid(scene, left.length, lang) : "" };
  }
  return scene.mode === "boat"
    ? seat(scene, stage, placeParts(scene).indexOf(part), chosen, lang)
    : pick(scene, part, chosen, lang);
}
