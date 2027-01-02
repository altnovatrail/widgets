// The pictures that take the whole flat panel of cells, each by the operation that gives it: how it
// is laid, which parts a move acts on and how long its motion lasts. A new one is a file of its own
// and a row here; the panel lays, names, taps and marks them all one way.
import type { AloneName } from "../../kinds/cells/alone.js";
import { aloneOf } from "../../kinds/cells/aloneParts.js";
import { BOUNCE, type BounceOptions } from "../../kinds/cells/bounce.js";
import type { Scene } from "../../kinds/cells/kind.js";
import { PINWHEEL, type PinwheelOptions, pinwheelOf } from "../../kinds/cells/pinwheel.js";
import { PULL, type PullOptions, pulledOf } from "../../kinds/cells/pull.js";
import type { State } from "../../kinds/cells/sheet.js";
import { SHOTS, type ShotsOptions } from "../../kinds/cells/shots.js";
import { STRIPS, type StripsOptions } from "../../kinds/cells/strips.js";
import { TRIANGLES, type TrianglesOptions } from "../../kinds/cells/triangles.js";
import type { Device } from "../cards/picture.js";
import { bounceMotion, bounceMoveParts, bouncePicture } from "./aloneBounce.js";
import type { AlonePicture, Margins } from "./alonePicture.js";
import { GLIDE_MS, pinwheelMoveParts, pinwheelPicture } from "./alonePinwheel.js";
import { PULL_MS, pullMoveParts, pullPicture } from "./alonePull.js";
import { shotsMoveParts, shotsPicture } from "./aloneShots.js";
import { stripsMoveParts, stripsPicture } from "./aloneStrips.js";
import { aloneRefusals, aloneWords } from "./aloneText.js";
import { trianglesMoveParts, trianglesPicture } from "./aloneTriangles.js";
import type { Language } from "./text.js";

interface Row {
  layout(options: unknown, width: number, on: Device, s: Margins): AlonePicture;
  moveParts(move: Readonly<Record<string, unknown>>): readonly string[];
  /** How long the change from one state to another moves, in milliseconds; none at 0. */
  motion(options: unknown, before: State, after: State): number;
  /** What the picture is, said to a screen reader. */
  panel(options: unknown, lang: Language): string;
}

const table: Readonly<Record<AloneName, Row>> = {
  [STRIPS]: {
    layout: (options, ...at) => stripsPicture(options as StripsOptions, ...at),
    moveParts: stripsMoveParts,
    motion: () => 0,
    panel: (_options, lang) => aloneWords(lang).strips.panel,
  },
  [PINWHEEL]: {
    layout: (options, ...at) => pinwheelPicture(options as PinwheelOptions, ...at),
    moveParts: pinwheelMoveParts,
    // Triangles taken away have nothing left to glide.
    motion: (_options, before, after) => {
      const [was, now] = [pinwheelOf(before), pinwheelOf(after)];
      return now?.laid !== true || was?.moved === now.moved ? 0 : GLIDE_MS;
    },
    panel: (options, lang) =>
      aloneWords(lang).pinwheel.panel((options as PinwheelOptions).inside === true),
  },
  [PULL]: {
    layout: (options, ...at) => pullPicture(options as PullOptions, ...at),
    moveParts: pullMoveParts,
    motion: (options, before, after) =>
      String(pulledOf(options as PullOptions, before)) ===
      String(pulledOf(options as PullOptions, after))
        ? 0
        : PULL_MS,
    panel: (_options, lang) => aloneWords(lang).pull.panel,
  },
  [TRIANGLES]: {
    layout: (options, ...at) => trianglesPicture(options as TrianglesOptions, ...at),
    moveParts: trianglesMoveParts,
    motion: () => 0,
    panel: (_options, lang) => aloneWords(lang).triangles.panel,
  },
  [BOUNCE]: {
    layout: (options, ...at) => bouncePicture(options as BounceOptions, ...at),
    moveParts: bounceMoveParts,
    motion: (options, ...states) => bounceMotion(options as BounceOptions, ...states),
    panel: (_options, lang) => aloneWords(lang).bounce.panel,
  },
  [SHOTS]: {
    layout: (options, ...at) => shotsPicture(options as ShotsOptions, ...at),
    moveParts: shotsMoveParts,
    motion: () => 0,
    panel: (options, lang) =>
      aloneWords(lang).shots.panel((options as ShotsOptions).apart !== undefined),
  },
};

/** The picture of the scene laid on a panel of a width, where one takes the panel; null where none. */
export function pictureOf(
  scene: Scene,
  width: number,
  on: Device,
  s: Margins,
): AlonePicture | null {
  const alone = aloneOf(scene);
  return alone === undefined ? null : table[alone.name].layout(alone.options, width, on, s);
}

/** The parts a move of such a picture acts on; undefined for a move of any other operation. */
export function pictureMoveParts(name: string, move: unknown): readonly string[] | undefined {
  const row = Object.hasOwn(table, name) ? table[name as AloneName] : undefined;
  return row?.moveParts((move ?? {}) as Readonly<Record<string, unknown>>);
}

/** How long the scene's picture moves from one state to another, in milliseconds. */
export function pictureMotion(scene: Scene, before: State, after: State): number {
  const alone = aloneOf(scene);
  return alone === undefined ? 0 : table[alone.name].motion(alone.options, before, after);
}

/** What the scene's picture is, in words, and every refusal a tap on it may bring. */
export function pictureSaid(
  scene: Scene,
  lang: Language,
): { readonly panel: string; readonly refusals: readonly string[] } | undefined {
  const alone = aloneOf(scene);
  return alone === undefined
    ? undefined
    : {
        panel: table[alone.name].panel(alone.options, lang),
        refusals: aloneRefusals(alone.name, lang),
      };
}
