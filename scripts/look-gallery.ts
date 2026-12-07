// What just look shoots, apart from the browsers it drives: the words it is run with, the kind
// among them; the moments of each scene vector — as given, where its first sequence ends, and, for
// one vector of cells, the frames of a fold and of the eye's move between its places —, the drag
// that turns the eye of cells off its place, how each screenshot is named and the index of the
// folder.

import { MOVE } from "../drawing/cells/table.ts";
import { FRAME_MS, FRAMES } from "./prototype-difference.ts";

/** The places of the eye, as the canvas names them in its data-view. */
export const VIEWS = ["table", "above"] as const;

/**
 * The learner's drag that turns the eye off its place, as a test or a screenshot makes it: from
 * the canvas's lower left corner, which the framing keeps clear of the sheet and its tabs, so far
 * right and up, in CSS pixels; the canvas names the eye so turned "turned" in its data-view.
 */
export const TURN = {
  from: (canvas: {
    readonly x: number;
    readonly y: number;
    readonly height: number;
  }): readonly [number, number] => [canvas.x + 3, canvas.y + canvas.height - 3],
  by: [120, -60] as const,
};

/** The vector whose fold and whose eye's move are shot frame by frame, and the line it folds along. */
export const MOVING = { vector: "fold-4x4-a1", line: "v1" } as const;

/** A moment shot in motion: its name in the file's, and the time since the motion began, in ms. */
export interface Moment {
  readonly moment: string;
  readonly ms: number;
}

const ms = (n: number) => String(n).padStart(4, "0");

/**
 * The frames of the fold shot from each place: those the comparison with the prototype reads, in
 * flight, past upright, at the flap's touch, pressed with the paint coming on, opening and nearly
 * open; the sheet at rest is the vector's end.
 */
export const FOLD_MOMENTS: readonly Moment[] = FRAMES.filter((f) => f.name !== "rest").map((f) => ({
  moment: `fold-${ms(f.frame * FRAME_MS)}-${f.name}`,
  ms: f.frame * FRAME_MS,
}));

/** The frames of the eye's move shot, from each place to the other: a fifth, half and four fifths of the way. */
export const CAMERA_MOMENTS: readonly Moment[] = [0.2, 0.5, 0.8].map((k) => ({
  moment: `camera-${ms(k * MOVE)}`,
  ms: k * MOVE,
}));

/**
 * A screenshot's file: the vector, the moment — none as given, "end" where its first sequence
 * ends, a frame of the fold or the eye's move —, the place of the eye, or the one it left during
 * its move, none for a drawing with no eye, the engine and the theme.
 */
export function shotFile(shot: {
  readonly vector: string;
  readonly moment: string;
  readonly view: string;
  readonly engine: string;
  readonly theme: string;
}): string {
  const moment = shot.moment === "" ? "" : `+${shot.moment}`;
  const view = shot.view === "" ? "" : `-${shot.view}`;
  return `${shot.vector}${moment}${view}-${shot.engine}-${shot.theme}.png`;
}

/** The vectors a run shoots: those named, or all where none is. */
export function wanted(names: readonly string[], vector: string): boolean {
  return names.length === 0 || names.includes(vector);
}

/** Where a vector's first sequence ends, to resume at: its last state and the count of its moves; none with no state. */
export function ending(vector: {
  readonly sequences?: readonly (readonly { readonly state?: unknown }[])[];
}): { readonly state: unknown; readonly version: number } | undefined {
  const steps = (vector.sequences?.[0] ?? []).filter((s) => s.state !== undefined);
  const last = steps.at(-1);
  return last === undefined ? undefined : { state: last.state, version: steps.length };
}

/** What just look is run with: the folder, the vectors named, a phone's width, and the kind. */
export interface LookWords {
  readonly folder: string;
  readonly names: readonly string[];
  readonly phone: boolean;
  readonly kind: string;
}

/**
 * Reads the words just look passes on: the folder first, then the vectors by name, with `--phone`
 * and `--kind=<kind>` anywhere among them, so that neither is taken for the folder; cells where no
 * kind is named. Undefined where no folder is given, or the kind is named twice or is no name.
 */
export function lookWords(words: readonly string[]): LookWords | undefined {
  const kinds = words.filter((w) => w.startsWith("--kind="));
  const [folder, ...names] = words.filter((w) => w !== "--phone" && !w.startsWith("--kind="));
  const kind = kinds[0]?.slice("--kind=".length) ?? "cells";
  // Any other switch, `--kind line` among them, is refused rather than taken for a vector's name.
  const strange = [folder, ...names].some((w) => w?.startsWith("--"));
  if (folder === undefined || strange || kinds.length > 1 || !/^[a-z][a-z0-9_]*$/.test(kind)) {
    return undefined;
  }
  return { folder, names, phone: words.includes("--phone"), kind };
}

/** The folder's index.md: what the screenshots are, how to take them again, and each by its link. */
export function gallery(files: readonly string[], phone = false, kind = "cells"): string {
  const width = phone ? "at a phone's width" : "at the test host's width";
  const again = `Taken again by \`just look <folder>${phone ? " --phone" : ""}${kind === "cells" ? "" : ` --kind=${kind}`}\`, into a folder of their own: the shots at the other width take the same names.`;
  const about =
    kind === "cells"
      ? [
          `Each scene vector of \`kinds/cells/vectors/\` that the kind takes, as given and, with \`+end\`, where its first sequence ends, laid at once; from both places of the canvas's eye, \`-table\` and \`-above\`, and turned off the place above by the learner's drag begun off the sheet, \`-turned\`, but a scene seen flat, which lies on the flat panel and is shot once, with no place in its name; in Chromium, WebKit and Firefox, light and dark, the interface in Russian; the iframe ${width}, which sets where the eye first stands.`,
          `With motion, \`${MOVING.vector}\`: \`+fold-<ms>-<phase>\`, frames of the fold along ${MOVING.line} from each place, in milliseconds since it began; \`+camera-<ms>\`, frames of the eye's move, named by the place it left.`,
        ]
      : [
          `Each scene vector of \`kinds/${kind}/vectors/\` that the kind takes, as given and, with \`+end\`, where its first sequence ends, laid at once; in Chromium, WebKit and Firefox, light and dark, the interface in Russian; the iframe ${width}.`,
        ];
  return [
    `# Screenshots of the drawing of ${kind}`,
    "",
    ...about,
    again,
    "",
    ...files.map((file) => `- [${file}](${file})`),
    "",
  ].join("\n");
}
