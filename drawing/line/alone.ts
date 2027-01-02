// The pictures that take the whole panel of line, each by the operation that gives it: how it is
// laid, which parts a move acts on and what it is to a screen reader. A new one is a file of its own
// and a row here; the panel lays, names, taps and marks them all one way, aloneDrawing.ts.
import type { AloneName } from "../../kinds/line/alone.js";
import { aloneOf } from "../../kinds/line/aloneParts.js";
import { AXES, type AxesOptions } from "../../kinds/line/axes.js";
import { BESIDE, type BesideOptions } from "../../kinds/line/beside.js";
import type { Move, Scene } from "../../kinds/line/kind.js";
import { STACK, type StackOptions } from "../../kinds/line/stack.js";
import { ZERO, type ZeroOptions } from "../../kinds/line/zero.js";
import { type Device, device } from "../cards/picture.js";
import type { Margins } from "../cells/alonePicture.js";
import type { Box, Size } from "../frame.js";
import type { Mark } from "../solver.js";
import { axesMoveParts, axesPicture } from "./aloneAxes.js";
import { besideMoveParts, besidePicture } from "./aloneBeside.js";
import type { AlonePicture } from "./alonePicture.js";
import { stackMoveParts, stackPicture } from "./aloneStack.js";
import { aloneWords } from "./aloneText.js";
import { zeroMoveParts, zeroPicture } from "./aloneZero.js";
import { type Drawn, rect, words } from "./shapes.js";
import type { Language } from "./text.js";

interface Row {
  layout(options: unknown, width: number, on: Device, s: Margins): AlonePicture;
  moveParts(move: Readonly<Record<string, unknown>>): readonly string[];
  panel(options: unknown, lang: Language): string;
  /** Whether no tap takes a move back, so that the panel lays the learner's undo over the picture. */
  readonly undoes: boolean;
}

const table: Readonly<Record<AloneName, Row>> = {
  [ZERO]: {
    layout: (options, ...at) => zeroPicture(options as ZeroOptions, ...at),
    moveParts: zeroMoveParts,
    panel: (_options, lang) => aloneWords(lang).zero.panel,
    undoes: false,
  },
  [AXES]: {
    layout: (options, ...at) => axesPicture(options as AxesOptions, ...at),
    moveParts: axesMoveParts,
    panel: (options, lang) => {
      const { panel, sortPanel } = aloneWords(lang).axes;
      return (options as AxesOptions).sort ? sortPanel : panel;
    },
    undoes: false,
  },
  [STACK]: {
    layout: (options, ...at) => stackPicture(options as StackOptions, ...at),
    moveParts: stackMoveParts,
    panel: (options, lang) => aloneWords(lang).stack.panel((options as StackOptions).ask),
    undoes: true,
  },
  [BESIDE]: {
    layout: (options, ...at) => besidePicture(options as BesideOptions, ...at),
    moveParts: besideMoveParts,
    panel: (options, lang) =>
      aloneWords(lang).beside.panel((options as BesideOptions).play === "lay"),
    undoes: false,
  },
};

/** The room round a picture, in CSS px. */
const MARGINS: Readonly<Record<Device, Margins>> = {
  phone: { top: 8, edge: 8, gap: 8, bottom: 8 },
  ipad: { top: 16, edge: 20, gap: 14, bottom: 14 },
};

/** A picture laid on its panel. */
export interface AloneLayout extends Size {
  readonly name: AloneName;
  readonly picture: AlonePicture;
}

/** The scene's picture laid on a panel of a width; the scene has one, or this throws. */
export function aloneLayout(scene: Scene, width: number): AloneLayout {
  const alone = aloneOf(scene);
  if (alone === undefined) throw new Error("the scene has no picture of its own");
  const on = device(width);
  const margins = MARGINS[on];
  const picture = table[alone.name].layout(alone.options, width, on, margins);
  return {
    name: alone.name,
    picture,
    width,
    height: Math.ceil(picture.bottom + margins.bottom),
  };
}

/** What the scene's picture is, in words. */
export function alonePanel(scene: Scene, lang: Language): string {
  const alone = aloneOf(scene);
  return alone === undefined ? "" : table[alone.name].panel(alone.options, lang);
}

/** Whether the panel lays the learner's undo over the scene's picture. */
export function aloneUndoes(scene: Scene): boolean {
  const alone = aloneOf(scene);
  return alone !== undefined && table[alone.name].undoes;
}

/** The parts a move on a picture acts on; none for a supposition, or a move of any other operation. */
export function aloneMoveParts(move: Move): readonly string[] {
  const [name = "", held] = Object.entries(move)[0] ?? [];
  const row = Object.hasOwn(table, name) ? table[name as AloneName] : undefined;
  return row?.moveParts((held ?? {}) as Readonly<Record<string, unknown>>) ?? [];
}

/** The type of the best path's numbers, in CSS px, and their pill's height. */
const STEP = { type: 11, tall: 15 } as const;

/** The places of a part along the path, a run of three or more in turn by its ends. */
function placesSaid(label: string): string {
  const places = label.split(" ").map(Number);
  const runs: number[][] = [];
  for (const place of places) {
    const run = runs.at(-1);
    if (run?.at(-1) === place - 1) run.push(place);
    else runs.push([place]);
  }
  return runs.map((run) => (run.length > 2 ? `${run[0]}–${run.at(-1)}` : run.join(" "))).join(" ");
}

/**
 * The best path's numbers, each on a pill over the top left corner of its part, where no badge and
 * little of the part's own number lies, within the panel: which of the parts ringed comes first.
 */
export function stepPills(
  marks: readonly Mark[],
  boxes: ReadonlyMap<string, Box>,
  panel: Size,
): readonly Drawn[] {
  return marks.flatMap(({ id, label }): readonly Drawn[] => {
    const box = boxes.get(id);
    if (box === undefined || label === undefined) return [];
    const said = placesSaid(label);
    const width = Math.max(STEP.tall, said.length * STEP.type * 0.62 + 7);
    const x = Math.max(1, Math.min(box.x - STEP.tall / 2, panel.width - width - 1));
    const y = Math.max(1, box.y - STEP.tall / 2);
    return [
      rect("step-pill", x, y, width, STEP.tall, STEP.tall / 2),
      words("step-number", x + width / 2, y + STEP.tall / 2, STEP.type, said),
    ];
  });
}
