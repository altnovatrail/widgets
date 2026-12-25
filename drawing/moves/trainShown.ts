// What a state of a train lays on the panel, worked out with no DOM over its layout: the train where
// its seconds have brought it, the bridge or the post it passes, a dot where its front stood at each
// second, each length on its arrow, places on its way, and the tutor's showing of the whole way, the
// train drawn once more where it is just off; and every part of them with its label and what it
// shows. The log beside them is the one every mode writes, shown.ts's.
import { type State, secondOf } from "../../kinds/moves/kind.js";
import { BRIDGE, lengthPart, POST, placePart, SECOND, TRAIN } from "../../kinds/moves/parts.js";
import { frontAt, restAt, wayOf } from "../../kinds/moves/train.js";
import { type Long, longs, type TrainScene } from "../../kinds/moves/trainScene.js";
import type { Box } from "../frame.js";
import { circle, rect } from "../line/shapes.js";
import { ASKED, gapArrow, type Item, type Over, roomed, type Told } from "./items.js";
import type { LaidTrain, TrainSizes } from "./trainLayout.js";
import { alongAt, stretch, trainBox } from "./trainLayout.js";
import {
  bridgeFigures,
  flagFigures,
  postFigures,
  railFigure,
  trainFigures,
} from "./trainPictures.js";
import { metres, trainPace, trainSaid, waySaid } from "./trainText.js";

/** The least side of a part a mark is drawn round. */
const LEAST = 24;

/** Whether a length is a question mark: the one asked until the answer is shown, or one hidden. */
export const askedLength = (
  { goal }: TrainScene,
  long: Long,
  { hidden, showing }: Pick<Over, "hidden" | "showing">,
): boolean =>
  hidden.has(lengthPart(long)) ||
  (goal?.asks === "length" && goal.of === long && showing?.answer == null);

/** Whether the log writes a question mark for what is not off yet, as it would tell a length asked. */
export const askedRest = (
  scene: TrainScene,
  rest: number,
  over: Pick<Over, "hidden" | "showing">,
): boolean => rest > 0 && askedLength(scene, "train", over);

/** A box about a middle in a row, kept within the panel. */
function roomAbout(middle: number, row: Box, wide: number, width: number): Box {
  const x = Math.min(Math.max(middle - wide / 2, 0), width - wide);
  return { ...row, x, width: wide };
}

/** Where a length is written: over the train, or under the bridge. */
function lengthBox(
  { train }: TrainScene,
  l: LaidTrain,
  long: Long,
  front: number,
  s: TrainSizes,
  width: number,
): Box {
  const [row, middle] =
    long === "train"
      ? ([l.over, alongAt(l, front - train.length / 2)] as const)
      : ([l.under, alongAt(l, (train.bridge ?? 0) / 2)] as const);
  return roomAbout(middle, row, s.lengthRoom, width);
}

/** A flag's box: its head over the train's row, its pole down to the rails. */
function flagBox(l: LaidTrain, place: number, s: TrainSizes): Box {
  const top = l.train.y + l.train.height - s.flag - l.train.height * 0.6;
  return {
    x: alongAt(l, place) - s.flag / 2,
    y: top,
    width: s.flag,
    height: l.train.y + l.train.height - top,
  };
}

/** Everything of the picture, back to front, the button aside. */
export function trainItems(
  scene: TrainScene,
  state: State,
  l: LaidTrain,
  s: TrainSizes,
  width: number,
  over: Over,
): Item[] {
  const { train } = scene;
  const { lang } = over;
  const second = over.moment?.at[0] ?? secondOf(scene, state);
  const front = frontAt(train, second);
  const box = trainBox(l, train, front);
  const items: Item[] = [roomed("pace", l.pace, s.size, trainPace(train, lang))];
  if (train.bridge !== null) {
    items.push(...bridgeFigures(stretch(l, l.bridge, 0, train.bridge)));
  }
  items.push(railFigure(l.bridge));
  if (over.showing?.way === true) items.push(...wayItems(scene, l, s, over));
  items.push(...trainFigures(box));
  if (train.bridge === null) {
    items.push(...postFigures(l.start, l.train.y - 8, l.bridge.y + l.bridge.height));
  }
  for (let at = 0; at <= Math.floor(second); at++) {
    items.push(circle("step", alongAt(l, frontAt(train, at)), l.bridge.y + 1.5, 2.5));
  }
  train.places.forEach((place, i) => {
    if (!over.hidden.has(placePart(i + 1))) items.push(...flagFigures(flagBox(l, place, s)));
  });
  const long = (of: Long, metresLong: number, from: number, at: "top" | "bottom"): Item[] => {
    const room = lengthBox(scene, l, of, front, s, width);
    const asks = askedLength(scene, of, over);
    const known = of === answerOf(scene, over) ? "gap answer" : "gap";
    const look = asks ? "gap asked" : known;
    const line = at === "top" ? room.y + 4 : room.y + room.height - 4;
    const text = { ...room, y: at === "top" ? room.y + 8 : room.y, height: room.height - 8 };
    return [
      gapArrow(alongAt(l, from), alongAt(l, from + metresLong), line, 4),
      roomed(look, text, s.lengthSize, metres(asks ? ASKED : metresLong, lang)),
    ];
  };
  items.push(...long("train", train.length, front - train.length, "bottom"));
  if (train.bridge !== null) items.push(...long("bridge", train.bridge, 0, "top"));
  return items;
}

/** The length the answer writes in place of its question mark. */
const answerOf = ({ goal }: TrainScene, { showing }: Over): Long | undefined =>
  goal?.asks === "length" && showing?.answer != null ? goal.of : undefined;

/** The way of the front: the train where it is just off, dashed, and the metres on their arrow. */
function wayItems(scene: TrainScene, l: LaidTrain, s: TrainSizes, over: Over): Item[] {
  const { train } = scene;
  const way = wayOf(train);
  const there = trainBox(l, train, way);
  const asked = longs.filter((of) => askedLength(scene, of, over));
  return [
    rect("way-end", there.x, there.y, there.width, there.height - 3, 4),
    { ...gapArrow(alongAt(l, 0), alongAt(l, way), l.note.y + 4, 4), look: "gap-line way-line" },
    roomed(
      "minute-said",
      { ...stretch(l, l.note, 0, way), y: l.note.y + 8, height: l.note.height - 12 },
      s.size,
      waySaid(train, over.lang, asked),
    ),
  ];
}

const atLeast = (box: Box): Box => {
  const width = Math.max(LEAST, box.width);
  return { ...box, x: box.x - (width - box.width) / 2, width };
};

/** The parts of the picture and the button, each with what it shows. */
export function trainParts(
  scene: TrainScene,
  state: State,
  l: LaidTrain,
  s: TrainSizes,
  width: number,
  over: Over,
): Map<string, Told> {
  const { train } = scene;
  const w = trainSaid(train, over.lang);
  const second = secondOf(scene, state);
  const front = frontAt(train, second);
  const rest = restAt(train, second);
  const told = (of: Long, length: number): Told => ({
    label: w.lengths[of],
    look: askedLength(scene, of, over) ? "" : metres(length, over.lang),
    box: lengthBox(scene, l, of, front, s, width),
  });
  const parts = new Map<string, Told>([
    [
      TRAIN,
      {
        label: w.train,
        look: rest === 0 ? w.off : `${w.front} ${metres(front, over.lang)}`,
        box: atLeast(trainBox(l, train, front)),
      },
    ],
    [lengthPart("train"), told("train", train.length)],
  ]);
  if (train.bridge === null) {
    const box = { ...l.train, x: l.start, y: l.train.y - 8, width: 0 };
    const height = l.bridge.y + l.bridge.height - box.y;
    parts.set(POST, { label: w.post, look: "", box: atLeast({ ...box, height }) });
  } else {
    const box = atLeast(stretch(l, l.bridge, 0, train.bridge));
    parts.set(BRIDGE, { label: w.bridge, look: "", box });
    parts.set(lengthPart("bridge"), told("bridge", train.bridge));
  }
  train.places.forEach((place, i) => {
    const label = `${w.place} ${i + 1}`;
    parts.set(placePart(i + 1), { label, look: "", box: flagBox(l, place, s) });
  });
  if (l.button !== null) parts.set(SECOND, { label: w.button, look: "", box: l.button });
  return parts;
}
