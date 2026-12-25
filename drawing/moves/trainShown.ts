// What a state of a train lays on the panel, worked out with no DOM over its layout: the train where
// its seconds have brought it, the bridge or the post it passes with the letters it is named by, a
// dot where its front stood at each second, each length on its arrow, places on its way, and the tutor's showing of the whole way, the
// train drawn once more where it is just off; and every part of them with its label and what it
// shows. The log beside them is the one every mode writes, shown.ts's.
import { chosenOf, type State, secondOf } from "../../kinds/moves/kind.js";
import { BRIDGE, lengthPart, POST, placePart, SECOND, TRAIN } from "../../kinds/moves/parts.js";
import { frontAt, restAt, type Train, wayOf } from "../../kinds/moves/train.js";
import { type Long, longs, type TrainScene } from "../../kinds/moves/trainScene.js";
import { reckon } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { circle, rect } from "../line/shapes.js";
import { ASKED, gapArrow, type Item, type Over, optionItems, roomed, type Told } from "./items.js";
import type { LaidTrain, TrainSizes } from "./trainLayout.js";
import { alongAt, POLE, stretch, trainBox } from "./trainLayout.js";
import {
  bridgeFigures,
  flagFigures,
  levelFigure,
  postFigures,
  railFigure,
  trainFigures,
  treeAt,
  tunnelFigures,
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

/** A flag's box, to the right of its pole: its cloth over the train's row, down to the rails. */
const flagBox = (l: LaidTrain, place: number, s: TrainSizes): Box => ({
  x: alongAt(l, place) + POLE,
  y: l.over.y,
  width: s.flag,
  height: l.bridge.y - l.over.y,
});

/** The tree's box, under the rails about where the front stands at first. */
function treeBox(l: LaidTrain): Box {
  const side = l.bridge.height + l.under.height - 4;
  return { x: l.start - side / 2, y: l.bridge.y + 4, width: side, height: side };
}

/** What the train passes, behind it: the bridge or the tunnel; and before it, the post or the tree. */
function passedItems({ look, bridge }: Train, l: LaidTrain): readonly [Item[], Item[]] {
  // Under the arrow of the train's length, whose end stands here at first.
  const top = l.train.y;
  if (bridge === null) {
    if (look === "post") return [[], postFigures(l.start, top, l.bridge.y + l.bridge.height)];
    return [[], [treeAt(treeBox(l)), levelFigure(l.start, top, l.bridge.y)]];
  }
  const own = (row: Box): Box => stretch(l, row, 0, bridge);
  if (look === "bridge") return [bridgeFigures(own(l.bridge)), []];
  return [tunnelFigures(own(l.roof), own(l.train), own(l.bridge)), []];
}

/** The letters of what the train passes: beyond the two ends of a bridge, or beside a post. */
function letterItems({ letters, look, bridge }: Train, l: LaidTrain, s: TrainSizes): Item[] {
  const width = 1.4 * s.lengthSize;
  const beside = look === "tree" ? treeBox(l).width / 2 : 4;
  const xs = bridge === null ? [l.start + beside] : [l.start - width - 2, alongAt(l, bridge) + 2];
  return letters.map((letter, i) =>
    roomed("letter", { ...l.bridge, x: xs[i] as number, width }, s.lengthSize, letter),
  );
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
  const [behind, before] = passedItems(train, l);
  items.push(...behind, railFigure(l.bridge));
  if (over.showing?.way === true) items.push(...wayItems(scene, l, s, over));
  items.push(...trainFigures(box), ...before, ...letterItems(train, l, s));
  for (let at = 0; at <= Math.floor(second); at++) {
    items.push(circle("step", alongAt(l, frontAt(train, at)), l.bridge.y + 1.5, 2.5));
  }
  train.places.forEach((place, i) => {
    if (!over.hidden.has(placePart(i + 1))) {
      items.push(...flagFigures(alongAt(l, place), flagBox(l, place, s)));
    }
  });
  const long = (of: Long, metresLong: number, from: number, at: "top" | "bottom"): Item[] => {
    const room = lengthBox(scene, l, of, front, s, width);
    const asks = askedLength(scene, of, over);
    const known = of === answerOf(scene, over) ? "gap answer" : "gap";
    const look = asks ? "gap asked" : known;
    const line = at === "top" ? room.y + 4 : room.y + room.height - 4;
    const text = { ...room, y: at === "top" ? room.y + 8 : room.y, height: room.height - 8 };
    const words = metres(asks ? ASKED : metresLong, lang);
    // The train's length goes past the flags' cloths, so it has a ground of its own there.
    const wide = Math.min(text.width, reckon(words) * s.lengthSize + 6);
    const ground = { ...text, x: text.x + (text.width - wide) / 2, width: wide };
    const past = of === "train" && train.places.length > 0;
    return [
      ...(past ? [rect("gap-pill", ground.x, ground.y, wide, ground.height, 4)] : []),
      gapArrow(alongAt(l, from), alongAt(l, from + metresLong), line, 4),
      roomed(look, text, s.lengthSize, words),
    ];
  };
  items.push(...long("train", train.length, front - train.length, "bottom"));
  if (train.bridge !== null) items.push(...long("bridge", train.bridge, 0, "top"));
  items.push(...optionItems(l.options, chosenOf(scene, state)));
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
    const { y } = l.train;
    const tree = treeBox(l);
    const box =
      train.look === "tree"
        ? { ...tree, y, height: tree.y + tree.height - y }
        : { x: l.start, y, width: 0, height: l.bridge.y + l.bridge.height - y };
    parts.set(POST, { label: w.passed, look: "", box: atLeast(box) });
  } else {
    const row = { ...l.bridge, y: train.look === "tunnel" ? l.roof.y : l.bridge.y };
    const height = l.bridge.y + l.bridge.height - row.y;
    const box = atLeast(stretch(l, { ...row, height }, 0, train.bridge));
    parts.set(BRIDGE, { label: w.passed, look: "", box });
    parts.set(lengthPart("bridge"), told("bridge", train.bridge));
  }
  train.places.forEach((place, i) => {
    const label = `${w.place} ${i + 1}`;
    parts.set(placePart(i + 1), { label, look: "", box: flagBox(l, place, s) });
  });
  if (l.button !== null) parts.set(SECOND, { label: w.button, look: "", box: l.button });
  return parts;
}
