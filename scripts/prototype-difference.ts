// What the comparison of a fold's frames with the prototype's reckons, apart from the browser that
// just compare-prototype drives: the frames read, each by its phase of the fold, the scene, how two
// frames are told apart and the table printed. just look takes the same frames of a fold.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));

/** A frame of the fake clock, in milliseconds: it gives requestAnimationFrame every 16 ms. */
export const FRAME_MS = 16;

/** A channel differs by more than this, of 255, for its pixel to count as different. */
export const THRESHOLD = 32;

/** The share of pixels that may differ in a frame. */
export const LIMIT = 0.01;

/** The width of the host's iframe, and so of the widget's canvas, in CSS pixels; the canvas is 16:10. */
export const WIDTH = 800;

/**
 * The frames compared, each by the count of frames since the fold began: the flap in flight and
 * past upright, its first touch of the sheet, the paint coming on while it is pressed, the flap
 * opening and nearly flat, and the sheet at rest once the paint is on.
 */
export const FRAMES = [
  { name: "flight", frame: 8 },
  { name: "upright", frame: 12 },
  { name: "touch", frame: 21 },
  { name: "paint", frame: 56 },
  { name: "opening", frame: 84 },
  { name: "open", frame: 92 },
  { name: "rest", frame: 200 },
] as const;

/** The scene: the prototype's first task, A1 painted on a sheet of 4 × 4, every cell the goal. */
export function scene(): unknown {
  const file = join(root, "kinds/cells/vectors/fold-4x4-a1.json");
  return (JSON.parse(readFileSync(file, "utf8")) as { scene: unknown }).scene;
}

/** A canvas as read: its size, its pixels as getImageData gives them, and the stage under it. */
export interface Shot {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array;
  /** The colour of the stage the canvas lies on, "#rrggbb". */
  readonly stage: string;
  /** The canvas as a PNG, a data URL. */
  readonly png: string;
}

/** A colour written "#rrggbb" or "#rgb", as its three channels. */
export function channels(colour: string): readonly [number, number, number] {
  const match = /^#([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(colour.trim());
  if (match === null) throw new Error(`not a colour written #rrggbb: ${colour}`);
  const digits = match[1] as string;
  const n = Number.parseInt(digits.length === 3 ? digits.replace(/./g, "$&$&") : digits, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** What two frames differ by: the pixels that differ, their share and a map of them. */
export interface Difference {
  /** The pixels that differ in a channel at all. */
  readonly any: number;
  readonly differing: number;
  readonly share: number;
  /** RGBA: a pixel that differs red, the others the widget's frame dimmed to grey. */
  readonly map: Uint8Array;
}

/**
 * The difference of two frames of one size, each pixel laid over its own stage first: a canvas's
 * pixel that is nearly transparent has channels that mean nothing alone.
 */
export function difference(a: Shot, b: Shot, threshold: number = THRESHOLD): Difference {
  if (a.width !== b.width || a.height !== b.height) {
    throw new Error(`the frames differ in size: ${a.width}×${a.height}, ${b.width}×${b.height}`);
  }
  const under = [channels(a.stage), channels(b.stage)] as const;
  const map = new Uint8Array(a.width * a.height * 4);
  let differing = 0;
  let any = 0;
  for (let p = 0; p < a.width * a.height; p++) {
    const i = p * 4;
    let most = 0;
    let grey = 0;
    for (let c = 0; c < 3; c++) {
      const over = (shot: Shot, stage: readonly number[]) => {
        const alpha = (shot.data[i + 3] as number) / 255;
        return (shot.data[i + c] as number) * alpha + (stage[c] as number) * (1 - alpha);
      };
      const x = over(a, under[0]);
      const y = over(b, under[1]);
      most = Math.max(most, Math.abs(Math.round(x) - Math.round(y)));
      grey += y / 3;
    }
    if (most > 0) any += 1;
    if (most > threshold) {
      differing += 1;
      map.set([255, 0, 0, 255], i);
    } else {
      const dim = Math.round(grey * 0.35);
      map.set([dim, dim, dim, 255], i);
    }
  }
  return { any, differing, share: differing / (a.width * a.height), map };
}

/** The table of the measurement: each frame, its pixels that differ, their share, and whether it passes. */
export function table(
  rows: readonly {
    readonly name: string;
    readonly frame: number;
    readonly difference: Difference;
  }[],
): string {
  const lines = [
    `| Frame | Since the fold began, ms | Pixels that differ at all | Pixels that differ by more than ${THRESHOLD}/255 | Their share | Within ${LIMIT * 100}% |`,
    "|---|---|---|---|---|---|",
  ];
  for (const { name, frame, difference } of rows) {
    lines.push(
      `| ${name} | ${frame * FRAME_MS} | ${difference.any.toLocaleString("en-US")} | ${difference.differing.toLocaleString("en-US")} | ${(difference.share * 100).toFixed(2)}% | ${difference.share <= LIMIT ? "yes" : "no"} |`,
    );
  }
  return lines.join("\n");
}
