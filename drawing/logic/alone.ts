// The pictures that take the whole panel of logic, each by its name in the scene: how it is laid,
// which parts a move acts on and what it is to a screen reader. A new one is a file of its own and a
// row here; the panel lays, names, taps and marks them all one way, logicDrawing.ts.
import { isObject } from "../../cores/json.js";
import { casePart, HEARD, NEXT } from "../../kinds/logic/heard.js";
import type { Move, Scene } from "../../kinds/logic/kind.js";
import { type Alone, partsAlone } from "../../kinds/logic/pictures.js";
import { TIES, tellerPart, tiePart } from "../../kinds/logic/ties.js";
import { type Device, device } from "../cards/picture.js";
import type { Margins } from "../cells/alonePicture.js";
import type { Size } from "../frame.js";
import { heardLaid } from "./aloneHeard.js";
import type { AlonePicture } from "./alonePicture.js";
import { aloneWords } from "./aloneText.js";
import { tiesLaid } from "./aloneTies.js";
import type { Language } from "./text.js";

/** The room round a picture, in CSS px. */
const MARGINS: Readonly<Record<Device, Margins>> = {
  phone: { top: 8, edge: 8, gap: 8, bottom: 8 },
  ipad: { top: 16, edge: 20, gap: 14, bottom: 14 },
};

/** A picture laid on its panel. */
export interface AloneLaid extends Size {
  readonly device: Device;
  readonly picture: AlonePicture;
}

/**
 * A scene's picture laid on a panel of a width, without what a lesson's step hides of it, and
 * without its buttons and their room on a child's task whose touches the host takes, `hosted`.
 */
export function aloneLaid(
  alone: Alone,
  width: number,
  hidden: readonly string[] = [],
  hosted = false,
): AloneLaid {
  const on = device(width);
  const margins = MARGINS[on];
  const room = { width, on, margins, hidden, hosted };
  const picture =
    alone.name === TIES
      ? tiesLaid(alone.options, alone.goal, room)
      : heardLaid(alone.options, room);
  return { device: on, picture, width, height: Math.ceil(picture.bottom + margins.bottom) };
}

/** What a picture is, in words. */
export function alonePanel(alone: Alone, lang: Language): string {
  const w = aloneWords(lang);
  return alone.name === TIES ? w.ties.panel(alone.options.ring) : w.heard.panel;
}

/** The part a tap makes a move on; none of a fork's supposition. */
export function aloneMoveParts(move: Move): readonly string[] {
  const held = move as unknown as Readonly<Record<string, unknown>>;
  const ties = held[TIES];
  if (isObject(ties)) {
    if (isObject(ties.tie)) return [tiePart(String(ties.tie.by))];
    if (isObject(ties.group)) return [tellerPart(String(ties.group.who))];
    return typeof ties.say === "string" ? [ties.say] : [];
  }
  const heard = held[HEARD];
  if (!isObject(heard)) return [];
  if (heard[NEXT] === true) return [NEXT];
  return typeof heard.cross === "string" ? [casePart(heard.cross)] : [];
}

/** The buttons of a scene's picture, by their parts. */
export const aloneButtons = ({ alone }: Pick<Scene, "alone">): readonly string[] =>
  alone === null
    ? []
    : partsAlone(alone)
        .filter((part) => part.of === "button")
        .map((part) => part.id);

/** Whether the rules may refuse a tap on a scene's picture, which the line under the panel says. */
export const aloneRefuses = ({ alone }: Pick<Scene, "alone">): boolean =>
  alone?.name === HEARD && alone.options.says.length > 1;
