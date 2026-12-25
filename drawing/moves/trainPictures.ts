// The figures of a train and of what it passes, in CSS pixels, worked out with no DOM: an engine and
// carriages coupled into one train of the length its scale gives, the last carriage of another
// colour, since it is the one that has to be off; the bridge on its arches; the post; and the flag
// at a place of the way.
import type { Box } from "../frame.js";
import { circle, type Drawn, path, rect } from "../line/shapes.js";

const round = (value: number): number => Math.round(value * 10) / 10;

/** The room between two carriages. */
const COUPLED = 2;

/** How many carriages a train is drawn with, its engine among them. */
export const carriages = (box: Box): number =>
  Math.max(2, Math.round(box.width / (box.height * 1.3)));

/** The train in its box, going to the right. */
export function trainFigures(box: Box): Drawn[] {
  const count = carriages(box);
  const wheel = box.height * 0.13;
  const own = (box.width - (count - 1) * COUPLED) / count;
  const [top, body] = [round(box.y), round(box.height - 2 * wheel)];
  return Array.from({ length: count }, (_, i): Drawn[] => {
    const x = box.x + i * (own + COUPLED);
    const engine = i === count - 1;
    const nose = round(Math.min(own * 0.45, body * 0.6));
    const [left, right, bottom] = [round(x), round(x + own), round(top + body)];
    const shape = engine
      ? path(
          "train-engine",
          `M${left} ${top} L${round(right - nose)} ${top} Q${right} ${top} ${right} ${bottom} L${left} ${bottom} Z`,
        )
      : rect(i === 0 ? "train-last" : "train-car", x, top, own, body, 2);
    const glass = Math.max(1, Math.floor(own / (box.height * 0.5)));
    const pane = own / (glass * 2 + 1);
    const windows = Array.from({ length: engine ? 1 : glass }, (_unused, n) =>
      rect("train-glass", x + pane * (2 * n + 1), top + body * 0.22, pane, body * 0.34, 1),
    );
    const wheels = [0.24, 0.76].map((share) =>
      circle("train-wheel", x + own * share, box.y + box.height - wheel, Math.min(wheel, own / 5)),
    );
    return [shape, ...windows, ...wheels];
  }).flat();
}

/** The rails the train goes on, along the top of a row. */
export const railFigure = (row: Box): Drawn => rect("rail", row.x - 6, row.y, row.width + 12, 3, 1);

/** The bridge under the rails: its deck and as many arches as it has room for. */
export function bridgeFigures(box: Box): Drawn[] {
  const deck = round(box.y + 3 + box.height * 0.22);
  const count = Math.max(1, Math.round(box.width / (box.height * 1.6)));
  const own = box.width / count;
  const pier = Math.min(4, own / 6);
  const bottom = round(box.y + box.height);
  const arches = Array.from({ length: count }, (_, i) => {
    const [left, right] = [round(box.x + i * own + pier), round(box.x + (i + 1) * own - pier)];
    return `M${left} ${bottom} L${left} ${round(deck + box.height * 0.4)} Q${round((left + right) / 2)} ${round(deck - box.height * 0.1)} ${right} ${round(deck + box.height * 0.4)} L${right} ${bottom} Z`;
  });
  const [x, right] = [round(box.x), round(box.x + box.width)];
  return [
    path(
      "bridge",
      `M${x} ${round(box.y + 3)} L${right} ${round(box.y + 3)} L${right} ${bottom} L${x} ${bottom} Z ${arches.join(" ")}`,
    ),
  ];
}

/** The post beside the rails, about its middle, from a top to a bottom. */
export function postFigures(x: number, top: number, bottom: number): Drawn[] {
  const each = (bottom - top) / 5;
  const bands = [1, 3].map((i) => rect("post-band", x - 2.5, top + i * each, 5, each, 0));
  return [rect("post", x - 4, top, 8, bottom - top, 1), ...bands];
}

/** A flag at a place of the way: its pole down to the rails and its head, a disc a finger rings. */
export function flagFigures(box: Box): Drawn[] {
  const x = box.x + box.width / 2;
  const r = box.width / 2 - 2;
  return [
    rect("flag-pole", x - 1, box.y + 2 * r, 2, box.height - 2 * r, 0),
    circle("flag", x, box.y + r + 2, r),
  ];
}
