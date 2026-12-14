// What a drawing's camera does alike for every kind that lays its stage as one SVG: the view of the
// stage it shows, framing the boxes of parts named, and the scale and offset between the stage's
// pixels and the screen's, by which a part's box is reported and a touch goes to the stage. Nothing
// here names the DOM.

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** The stage's size in its own pixels. */
export interface Size {
  readonly width: number;
  readonly height: number;
}

/**
 * The width from an edge that reaches another as a host adds them: `from + width` is `to` or past
 * it. A difference rounded down falls short by a unit in the last place, and a host that holds a
 * corner on the far edge within the box would refuse it.
 */
function reach(from: number, to: number): number {
  let width = to - from;
  const ulp = Math.max(Math.abs(to), Math.abs(from), Number.MIN_VALUE) * Number.EPSILON;
  while (from + width < to) width += ulp;
  return width;
}

/** The box round points, grown by a pad on each side: each point within it as a host adds its sides. */
export function boxAround(points: readonly Point[], pad: number): Box {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [x, y] = [Math.min(...xs) - pad, Math.min(...ys) - pad];
  return { x, y, width: reach(x, Math.max(...xs) + pad), height: reach(y, Math.max(...ys) + pad) };
}

/** The box round two boxes. */
export function boxRound(a: Box, b: Box): Box {
  return boxAround(
    [a, b].flatMap((c) => [
      { x: c.x, y: c.y },
      { x: c.x + c.width, y: c.y + c.height },
    ]),
    0,
  );
}

/** The part of the stage the camera shows, in the stage's pixels. */
export type View = Box;

/** The whole stage. */
export function whole(stage: Size): View {
  return { x: 0, y: 0, width: stage.width, height: stage.height };
}

/**
 * The view that frames boxes on the stage: round them with a pad, widened to the stage's
 * proportion, never closer than a third of the stage's width; the whole stage where there are none.
 */
export function framing(stage: Size, boxes: readonly Box[]): View {
  if (boxes.length === 0 || stage.width <= 0 || stage.height <= 0) return whole(stage);
  const around = boxAround(
    boxes.flatMap((b) => [
      { x: b.x, y: b.y },
      { x: b.x + b.width, y: b.y + b.height },
    ]),
    16,
  );
  const ratio = stage.width / stage.height;
  const width = Math.max(around.width, around.height * ratio, stage.width / 3);
  const height = width / ratio;
  // Boxes as wide as the stage or wider are framed by the whole stage, never by a part of it.
  if (width >= stage.width) return whole(stage);
  const cx = around.x + around.width / 2;
  const cy = around.y + around.height / 2;
  return { x: cx - width / 2, y: cy - height / 2, width, height };
}

/** How the stage's pixels lie on the screen's under a view: screen = stage × scale + offset. */
export interface Fit {
  readonly scale: number;
  readonly x: number;
  readonly y: number;
}

/** The fit of a view on a screen's box of a size, the view centred where proportions differ. */
export function fitOf(view: View, size: Size): Fit {
  const scale = Math.min(size.width / view.width, size.height / view.height);
  return {
    scale,
    x: (size.width - view.width * scale) / 2 - view.x * scale,
    y: (size.height - view.height * scale) / 2 - view.y * scale,
  };
}

/** A box of the stage on the screen. */
export function onScreen(fit: Fit, box: Box): Box {
  return {
    x: box.x * fit.scale + fit.x,
    y: box.y * fit.scale + fit.y,
    width: box.width * fit.scale,
    height: box.height * fit.scale,
  };
}

/** A point of the screen on the stage. */
export function onStage(fit: Fit, p: Point): Point {
  return { x: (p.x - fit.x) / fit.scale, y: (p.y - fit.y) / fit.scale };
}
