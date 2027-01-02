// A picture of points, lines and words laid as large as a room holds, and then set in its place on the
// panel. Nothing here names the DOM.
import type { Box, Point } from "../frame.js";

/**
 * A picture by the largest scale its room holds. The words round its points take a room of their own
 * that no scale tells, so the scale is found by laying the picture, a little smaller each time until
 * it fits.
 */
export function fitted<Picture extends { readonly box: Box }>(
  drawn: Pick<Box, "width" | "height">,
  room: Pick<Box, "width" | "height">,
  lay: (scale: number) => Picture,
): Picture {
  let scale = Math.min(room.width / drawn.width, room.height / Math.max(drawn.height, 1));
  let laid = lay(scale);
  for (let tries = 0; tries < 40; tries++) {
    if (laid.box.width <= room.width && laid.box.height <= room.height) break;
    const over = Math.max(laid.box.width / room.width, laid.box.height / room.height);
    scale /= Math.max(1.01, 1 + (over - 1) * 0.9);
    laid = lay(scale);
  }
  return laid;
}

/** A thing of the picture moved with it: every point and box in it, whatever holds them. */
export function moved<Thing>(thing: Thing, by: Point): Thing {
  if (typeof thing !== "object" || thing === null) return thing;
  if (Array.isArray(thing)) return thing.map((one) => moved(one, by)) as Thing;
  const entries = Object.entries(thing).map(([name, value]) => [
    name,
    typeof value === "number" && (name === "x" || name === "y")
      ? value + by[name]
      : moved(value, by),
  ]);
  return Object.fromEntries(entries) as Thing;
}
