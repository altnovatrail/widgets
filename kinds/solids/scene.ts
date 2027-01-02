// A scene of the kind solids: a building of cubes on a floor of squares, its towers in one, two or
// three rows with an arrow at the front where the words give one, and a building beside it, as a
// task lays two; the squares the statement names it stands on, and the plan, the floor seen from
// above, that a learner fills with numbers, or the plan given with every tower's number, drawn in
// place of the building as a task's picture lays it; the views of it the scene lays — a grid a
// learner paints, a view given, or a view asked, a dashed box with "?" —; the row of options, the
// things a tap chooses among, pictures of the building, sides, other buildings and number cards;
// the scene's words for the arrow and the captions, since the widget knows no language; the views
// and the plan the panel keeps room for; the view the eye's view is laid beside where the scene
// lets the building be looked at from a side; or, in place of a building, dice standing still with
// flat faces beside them, "?" or their dots, and the supposition of dots on a flat face; a die that
// rolls along a track of squares; a tower of dice; a block of cubes, painted or not, told whole or
// by its cubes without paint alone; views told with nothing standing, to build by them; a tank of
// water with a solid beside it or in it; two blocks side by side; a closed box whose faces are laid
// flat two at a time; or a net;
// and at most one goal: which picture shows the building from a side or from above, which side a
// view is seen from, which building gives every view the scene lays — a scene of that goal lays no
// building, its views standing for it —, how many cubes there are, the plan filled, how many cubes
// make the row a wall, the layers of a block lifted, a block sawn apart or its cubes with so many
// painted faces, the squares of a net folded, the square a die has rolled to, the dots across
// from a face, in sight or out of it, the squares or the dots a building has outside, or the
// shortest way over a box. The reading refuses what the schema cannot say — rows of
// unlike lengths, more cubes than the kind's limit, an ID given twice, two things alike, a view
// given from a side that is not the building's from it, a floor the statement's ground does not
// tell, a wall the row cannot become, a die that shows two faces alike or across, a goal no thing
// of the box answers, or two do — and never takes what the schema refuses.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { idPattern } from "../line/things.js";
import {
  type Block,
  type Blocked,
  type BlockGoal,
  blockedOf,
  type LiftedGoal,
  liftedError,
  maxHigh,
  readBlock,
  readLevels,
} from "./block.js";
import {
  type Build,
  type BuildGoal,
  type Built,
  builtOf,
  givesView,
  maxFloor,
  readBuild,
} from "./build.js";
import {
  type Counted,
  cardOf,
  countOf,
  groundErrors,
  maxWall,
  planError,
  type Wall,
  wallOf,
} from "./count.js";
import {
  type Crossed,
  type Cuboid,
  type CuboidGoal,
  crossedOf,
  cuboidGoals,
  cuboidStepError,
  isLaying,
  layings,
  readCuboid,
  readOpened,
} from "./cuboid.js";
import {
  type DiceGoal,
  type Die,
  type Dotted,
  dottedOf,
  type Face,
  inView,
  isDie,
  maxDots,
  type OutOfSight,
  outOfSight,
} from "./dice.js";
import {
  acrossFrom,
  type CubeFace,
  colorOf,
  cornerText,
  doubled,
  type FoldedGoal,
  foldedError,
  foldingOf,
  makes,
  type Net,
  type Painted,
  readFolded,
  readNet,
  readPainted,
  readShape,
  rolled,
  type Shape,
} from "./net.js";
import {
  type Outer,
  type Outside,
  type OutsideGoal,
  outerOf,
  outsideGoals,
  outsides,
} from "./outside.js";
import {
  maxPainted,
  nearTint,
  type PaintedCount,
  type PaintedGoal,
  paintedCount,
  type SawnGoal,
} from "./paint.js";
import {
  copiesError,
  type Pair,
  type Paired,
  type PairGoal,
  pairedOf,
  pairGoals,
  pairNames,
  pairStepError,
  readApart,
  readPair,
} from "./pair.js";
import { idWhat, readId, readName, readWords } from "./read.js";
import {
  maxWater,
  noStone,
  readDepth,
  readTank,
  type Tank,
  type Tanked,
  type TankGoal,
  tankedOf,
  tankGoals,
} from "./tank.js";
import { type Lying, type LyingGoal, lyingOf, readTower, type Tower } from "./tower.js";
import {
  readLands,
  readSquare,
  readTrack,
  type SquareGoal,
  squareError,
  type Track,
  type Tracked,
  type TrackGoal,
  trackedOf,
  trackIdRefused,
} from "./track.js";
import { type From, froms, makersOf, type Rows, rowNames, sideView, topView } from "./views.js";
import { type Edged, type EdgeGoal, edgeNames, edgeOf, type WrappedGoal } from "./wrap.js";

/** The most rows of a building, from the back, and the most places in a row. */
export const maxRows = 3;
export const maxPlaces = 5;

/** The most cubes of one tower, and of the whole building. */
export const maxTower = 5;
export const maxCubes = 20;

/** The tallest tower of grade 1's buildings, which a plan to fill takes at least. */
export const planTower = 4;

/**
 * The tallest column of a picture among the options: a line's towers added, as the option of a
 * learner who adds the stacks of a column in place of taking the tallest; a view the scene lays
 * is the building's, no taller than its tallest tower.
 */
export const maxColumn = maxRows * maxTower;

/** The most views a scene lays, the most things of the row of options and the most views kept room for. */
export const maxViews = 4;
export const maxBox = 6;
export const maxRoom = froms.length + 1;

/**
 * The most buildings beside the building; the greatest number two buildings' cubes give, which a
 * square of the plan is written at most and a track's prints add up to; and the greatest on a card,
 * the small cubes of a tank's water.
 */
export const maxBeside = 1;
export const maxBuilt = 2 * maxCubes;
export const maxCard = maxWater;

/**
 * The most dots a goal of dice asks: 20, as the topics of dice keep a sum of faces, which a card of
 * up to two buildings' cubes would let pass.
 */
export const maxDotted = 20;

/** What a panel keeps room for: a view's grid from a side or from above, or the plan. */
export const roomNames = [...froms, "plan"] as const;
export type RoomName = (typeof roomNames)[number];

/**
 * The words a building beside's ID may not begin with, the other parts of the panel, so that no
 * tower of it, "<id>-front-1", is the part of a view, a thing of the box or a square of the plan.
 */
export const besideIdStart = /^(view|box|plan)(-|$)/;

/** The most dice a scene lays, and the most flat faces beside them: each face of each out of sight. */
export const maxDice = 2;
export const maxFaces = maxDice * outOfSight.length;

/**
 * What a die's ID may not be: one that begins as the other parts of its panel, so that no face of
 * it, "<id>-top", is the part of a flat face or of a thing of the box; or one that ends in a face's
 * name, so that no die is a face of another, "a-top" beside "a".
 */
export const dieIdRefused = /^(face|box)(-|$)|-(top|front|right|bottom|back|left)$/;

/** A square of a building's floor, by its tower's part, as the statement names the ground. */
export const squarePattern = new RegExp(`^(${rowNames.join("|")})-[1-${maxPlaces}]$`);

/** The words a scene gives: the arrow's, and a caption for each side and for above. */
export const wordNames = ["arrow", ...froms] as const;
export type WordName = (typeof wordNames)[number];

/** A picture of a building: from a side, each column's height from the left, or from above. */
export type Picture =
  { readonly shows: readonly number[] } | { readonly top: readonly (readonly number[])[] };

/** A view the scene lays: a grid to paint, a view asked, or a picture given. */
export type View =
  | {
      readonly id: string;
      readonly from: From;
      readonly paint: true;
      readonly label: string | null;
    }
  | { readonly id: string; readonly from: From; readonly ask: true; readonly label: string | null }
  | (Picture & { readonly id: string; readonly from: From | null; readonly label: string | null });

/** A side an eye looks from: every side of the building, not above it. */
export type Side = Exclude<From, "top">;
export const sides: readonly Side[] = froms.filter((from): from is Side => from !== "top");

/**
 * A thing of the row of options, by an ID of its own: a picture of a building; a side, in words, its label
 * or the scene's caption of the side; or a building, drawn with its front at the left where
 * `front` says so, as a task's pictures may lay their options; a card of a number, whose ID is
 * its number in figures; a square of the net the scene lays, whose ID is its face's; a shape of six
 * squares that may fold into a cube or not; or a cube by the colours of its three faces in sight.
 */
export type Thing =
  | (Picture & { readonly id: string })
  | { readonly id: string; readonly side: From; readonly label: string | null }
  | { readonly id: string; readonly rows: Rows; readonly front: "left" | null }
  | { readonly id: string; readonly number: number }
  | { readonly id: string; readonly face: string }
  | { readonly id: string; readonly net: Shape }
  | { readonly id: string; readonly cube: Painted };

/**
 * Which picture shows a side; which side a view given is seen from; which building it is; how many
 * cubes there are; the plan filled; how many cubes make the row a wall, given or a building beside;
 * the dots across from a face in sight, or the square of a net across from another; the dots on the
 * faces in sight, or on those out of sight; how many cubes of a block are left, or missing to the
 * full box, or which of its layers are lifted; the most cubes two views allow; which shape folds
 * into a cube, and which cube a net makes, or which of its squares are folded; how many cubes of a
 * painted block have so many painted faces, or the block sawn apart; the dots of a face of a
 * rolling die on a square, the prints it leaves added up, or the square it has come to; the lying
 * faces of a tower; the edge of the cubes without paint, or the layer laid round them; the fewest
 * cubes the views allow, or a building that gives them; the small cubes of a tank's layer, water or
 * stone, how far the stone lifts the water or how high the water stands in a second tank, or the
 * stone let down or a layer lifted out; the cubes of one of two blocks, or how many
 * of the first fill the second, or which come apart and how many layers of bricks are laid; how
 * many squares or dots a building has on its outside; the shortest way over a box or the square of
 * the way over two of its faces, a shortest way drawn, or the pairs of faces laid flat.
 */
export type Goal =
  | { readonly view: From }
  | { readonly side: string }
  | { readonly building: true }
  | { readonly count: true }
  | { readonly plan: true }
  | { readonly complete: Wall | { readonly to: string } }
  | DiceGoal
  | BlockGoal
  | LiftedGoal
  | { readonly most: true }
  | { readonly net: true }
  | { readonly cube: true }
  | FoldedGoal
  | PaintedGoal
  | SawnGoal
  | TrackGoal
  | SquareGoal
  | LyingGoal
  | EdgeGoal
  | WrappedGoal
  | BuildGoal
  | TankGoal
  | PairGoal
  | OutsideGoal
  | CuboidGoal;

/** The goals of dice, which a scene of dice alone asks. */
const diceGoals = ["opposite", "seen", "hidden"] as const;

/** The goals of a die that rolls along a track, which a scene of one alone asks. */
const trackGoals = ["lands", "prints", "square"] as const;

/** The goals of a block of cubes and of a net, which a scene of one alone asks. */
const blockGoals = ["left", "count", "missing", "lifted", "painted", "sawn"] as const;
const bareGoals = ["edge", "wrapped", "painted", "sawn"] as const;
const netGoals = ["opposite", "cube", "folded"] as const;

/** The goals of a scene that lays views and no building, which the views stand for. */
const viewsGoals = ["building", "most", "fewest", "built"] as const;

/** The goals of a building a learner builds by its views. */
const buildGoals = ["most", "fewest", "built"] as const;

/**
 * What makes the answer's view, or each view of the answer's building, by the view's ID; or what
 * shows a number: each tower's cubes and the cubes hidden, what each tower of a wall needs, or the
 * dots of each face the number adds up.
 */
export type Witness =
  | ReturnType<typeof makersOf>
  | { readonly views: Readonly<Record<string, ReturnType<typeof makersOf>>> }
  | Counted["witness"]
  | Dotted["witness"]
  | Blocked["witness"]
  | PaintedCount["witness"]
  | Tracked["witness"]
  | Lying["witness"]
  | Edged["witness"]
  | Built["witness"]
  | Tanked["witness"]
  | Paired["witness"]
  | Outer["witness"]
  | Crossed["witness"]
  | { readonly faces: Readonly<Record<string, CubeFace>> }
  | { readonly over: Readonly<Record<string, readonly [number, number]>> };

/** A building beside the building, by an ID of its own, with its caption. */
export interface Building {
  readonly id: string;
  readonly rows: Rows;
  readonly label: string | null;
}

export interface Scene {
  /**
   * The building's towers; null where the goal asks which building it is or which shape folds, or
   * the scene lays dice, a block of cubes or a net.
   */
  readonly rows: Rows | null;
  /** The dice the scene lays in place of a building, and the flat faces beside them. */
  readonly dice: readonly Die[];
  readonly faces: readonly Face[];
  /** The track the scene's one die rolls along; null where it stands still. */
  readonly track: Track | null;
  /** The tower of dice the scene lays in place of a building; null where it lays none. */
  readonly tower: Tower | null;
  /**
   * Whether a supposition lays dots on a flat face, the die on the next square of its track, a
   * tint on the cubes with so many painted faces or a way over a box, as a fork's options play it.
   */
  readonly suppose: boolean;
  /** The block of cubes the scene lays in place of a building; null where it lays none. */
  readonly block: Block | null;
  /** The net the scene lays in place of a building; null where it lays none. */
  readonly net: Net | null;
  /** The floor a learner builds on by the views the scene tells; null where nothing is built. */
  readonly build: Build | null;
  /** The tank of water, and the two blocks, a scene lays in place of a building. */
  readonly tank: Tank | null;
  readonly pair: Pair | null;
  /** The closed box a scene lays in place of a building; null where it lays none. */
  readonly cuboid: Cuboid | null;
  /** The building's caption, where the scene gives one. */
  readonly label: string | null;
  readonly beside: readonly Building[];
  /** The squares the statement names the building stands on, "row" for one row, or null. */
  readonly ground: "row" | readonly string[] | null;
  /** Whether the panel lays the plan, the floor seen from above, for a learner to fill. */
  readonly plan: boolean;
  /**
   * Whether the panel lays the plan given, each square with its tower's number, in place of the
   * building drawn in depth, as a task's picture gives the building by its plan.
   */
  readonly planGiven: boolean;
  readonly views: readonly View[];
  readonly box: readonly Thing[];
  readonly words: Readonly<Partial<Record<WordName, string>>>;
  readonly room: readonly RoomName[];
  /** The view given from a side that the eye's view is laid beside; null where none is looked at. */
  readonly look: string | null;
  readonly goal: Goal | null;
  /** The wall the goal asks the row made into; null where it asks none. */
  readonly wall: Wall | null;
  /**
   * The thing of the box that answers the goal, the number where the goal asks one, and what shows
   * it; null with no goal, and with the goals of the plan, of layers lifted, of squares folded, of
   * a block sawn apart and of a square rolled to, which no thing answers.
   */
  readonly answer: {
    readonly thing: string;
    readonly value: number | null;
    readonly witness: Witness;
  } | null;
}

/** The cards of the row of options. */
export const cardsOf = (box: readonly Thing[]) =>
  box.flatMap((thing) => ("number" in thing ? [thing] : []));

/** The part of a thing among the options, "box-<id>". */
export const boxPart = (id: string) => `box-${id}`;

/** Where a view is seen from, in words: "from the front", "from above". */
const seen = (from: From) => (from === "top" ? "from above" : `from the ${from}`);

/**
 * Two numbers at the end of an ID, which a view's may not have: the part of a view "a-1-2" would be
 * the part of the square 1-2 of a view "a".
 */
export const viewIdEnd = /-[0-9]+-[0-9]+$/;

/** A building's towers, the scene's or a thing's of the box, as the schema and the limits bound them. */
function readTowers(value: unknown, path: string, errors: SceneError[]): Rows | undefined {
  const items = array(value, path, errors, 1, maxRows);
  if (items === undefined) return undefined;
  const before = errors.length;
  const rows = items.map((item, r) => {
    const at = pointer(path, r);
    const places = array(item, at, errors, 1, maxPlaces) ?? [];
    return places.map((cubes, p) => integer(cubes, pointer(at, p), errors, 0, maxTower) ?? 0);
  });
  if (errors.length > before) return undefined;
  if (rows.some((row) => row.length !== rows[0]?.length)) {
    errors.push({ path, message: "rows of as many places each" });
    return undefined;
  }
  const cubes = rows.flat().reduce((sum, n) => sum + n, 0);
  if (cubes < 1 || cubes > maxCubes) {
    errors.push({ path, message: `1 to ${maxCubes} cubes in all` });
    return undefined;
  }
  return rows;
}

/** A building, the scene's or one beside it: its towers and its caption, and beside it its ID. */
function readBuilding(
  value: unknown,
  path: string,
  errors: SceneError[],
  taken: Set<string> | null,
): Building | undefined {
  const o = object(value, path, errors, taken === null ? ["rows"] : ["id", "rows"], ["label"]);
  if (o === undefined) return undefined;
  const before = errors.length;
  let id = "";
  if (taken !== null) {
    id = readId(o.id, pointer(path, "id"), errors, taken) ?? "";
    if (besideIdStart.test(id)) {
      errors.push({
        path: pointer(path, "id"),
        message: "an ID that begins with no view, box or plan",
      });
    }
  }
  const rows = readTowers(o.rows, pointer(path, "rows"), errors);
  const label =
    o.label === undefined ? null : (readWords(o.label, pointer(path, "label"), errors) ?? null);
  return rows === undefined || errors.length > before ? undefined : { id, rows, label };
}

function readBeside(value: unknown, errors: SceneError[]): Building[] {
  const taken = new Set<string>();
  return (array(value, "/beside", errors, 1, maxBeside) ?? []).flatMap(
    (item, i) => readBuilding(item, pointer("/beside", i), errors, taken) ?? [],
  );
}

/** The ground the statement names: "row", or squares of the floor, each once. */
function readGround(value: unknown, errors: SceneError[]): "row" | string[] | undefined {
  if (value === "row") return value;
  const items = array(value, "/ground", errors, 1, maxRows * maxPlaces);
  if (items === undefined) return undefined;
  const before = errors.length;
  const squares: string[] = [];
  items.forEach((item, i) => {
    const square = string(item, pointer("/ground", i), errors, squarePattern, "a square, back-1");
    if (square === undefined) return;
    if (squares.includes(square)) {
      errors.push({ path: pointer("/ground", i), message: "this square is given twice" });
    } else squares.push(square);
  });
  return errors.length > before ? undefined : squares;
}

const dots = (value: unknown, path: string, errors: SceneError[]) =>
  integer(value, path, errors, 1, maxDots);

/**
 * A die, in view by the dots of its top, front and right, or seen from above alone by its face's,
 * with its caption; three faces in sight alike or across are no die's.
 */
function readDie(
  value: unknown,
  path: string,
  errors: SceneError[],
  taken: Set<string>,
): Die | undefined {
  const above = isObject(value) && Object.hasOwn(value, "face");
  const o = object(value, path, errors, above ? ["id", "face"] : ["id", "top", "front", "right"], [
    "label",
  ]);
  if (o === undefined) return undefined;
  const before = errors.length;
  const id = readId(o.id, pointer(path, "id"), errors, taken);
  if (id !== undefined && dieIdRefused.test(id)) {
    errors.push({
      path: pointer(path, "id"),
      message: "an ID that begins with no face or box and ends in no face's name",
    });
  }
  const label =
    o.label === undefined ? null : (readWords(o.label, pointer(path, "label"), errors) ?? null);
  if (above) {
    const top = dots(o.face, pointer(path, "face"), errors);
    return errors.length > before || id === undefined || top === undefined
      ? undefined
      : { id, label, shows: { top } };
  }
  const [top, front, right] = (["top", "front", "right"] as const).map((face) =>
    dots(o[face], pointer(path, face), errors),
  );
  if (errors.length > before || id === undefined) return undefined;
  if (!isDie(top as number, front as number, right as number)) {
    errors.push({ path, message: "three faces of a die: no two alike, and no two that make 7" });
    return undefined;
  }
  return { id, label, shows: { top, front, right } as Die["shows"] };
}

function readDice(value: unknown, errors: SceneError[], taken: Set<string>): Die[] {
  return (array(value, "/dice", errors, 1, maxDice) ?? []).flatMap(
    (item, i) => readDie(item, pointer("/dice", i), errors, taken) ?? [],
  );
}

/**
 * The flat faces beside the dice: each a face out of sight of a die in view, once. A face of a die
 * the scene lays but the reading refused has that die's error alone.
 */
function readFaces(
  value: unknown,
  errors: SceneError[],
  taken: Set<string>,
  dice: readonly Die[],
  refused: (id: string) => boolean,
): Face[] {
  const faces: Face[] = [];
  (array(value, "/faces", errors, 1, maxFaces) ?? []).forEach((item, i) => {
    const at = pointer("/faces", i);
    const o = object(item, at, errors, ["id", "of", "face", "label"], ["dots"]);
    if (o === undefined) return;
    const before = errors.length;
    const id = readId(o.id, pointer(at, "id"), errors, taken);
    const of = string(o.of, pointer(at, "of"), errors, idPattern, idWhat);
    const face = string(o.face, pointer(at, "face"), errors, outOfSight, "bottom, back or left");
    const label = readWords(o.label, pointer(at, "label"), errors);
    if (o.dots !== undefined && o.dots !== true) {
      errors.push({ path: pointer(at, "dots"), message: "true" });
    }
    if (errors.length > before || id === undefined || label === undefined) return;
    if (refused(of as string)) return;
    const die = dice.find((d) => d.id === of);
    if (die === undefined || !inView(die)) {
      errors.push({ path: pointer(at, "of"), message: "a die in view, its three faces in sight" });
    } else if (faces.some((f) => f.of === of && f.face === face)) {
      errors.push({ path: at, message: "this face of the die is given twice" });
    } else {
      faces.push({ id, of: of as string, face: face as OutOfSight, label, dots: o.dots === true });
    }
  });
  return faces;
}

/** A picture's columns from a side, or its rows of squares from above, as the schema bounds them. */
function readPicture(
  o: Readonly<Record<string, unknown>>,
  path: string,
  errors: SceneError[],
  tallest: number,
  deepest = maxRows,
): Picture | undefined {
  const before = errors.length;
  if (Object.hasOwn(o, "shows")) {
    const at = pointer(path, "shows");
    const columns = array(o.shows, at, errors, 1, maxPlaces) ?? [];
    const shows = columns.map((n, c) => integer(n, pointer(at, c), errors, 0, tallest) ?? 0);
    return errors.length > before ? undefined : { shows };
  }
  const at = pointer(path, "top");
  const lines = array(o.top, at, errors, 1, deepest) ?? [];
  const top = lines.map((line, r) => {
    const squares = array(line, pointer(at, r), errors, 1, maxPlaces) ?? [];
    return squares.map((n, p) => integer(n, pointer(pointer(at, r), p), errors, 0, 1) ?? 0);
  });
  if (errors.length > before) return undefined;
  if (top.some((line) => line.length !== top[0]?.length)) {
    errors.push({ path: at, message: "rows of as many squares each" });
    return undefined;
  }
  return { top };
}

/** Whether a picture, or a thing that is none, is the building's view from a side or from above. */
export function shows(picture: Picture | Thing, rows: Rows, from: From): boolean {
  if ("shows" in picture) {
    return from !== "top" && JSON.stringify(picture.shows) === JSON.stringify(sideView(rows, from));
  }
  if ("top" in picture) {
    return from === "top" && JSON.stringify(picture.top) === JSON.stringify(topView(rows));
  }
  return false;
}

/** What a thing is, its ID, label and front left out: two things alike are one text. */
function thingText(thing: Thing): string {
  if ("shows" in thing) return JSON.stringify({ shows: thing.shows });
  if ("top" in thing) return JSON.stringify({ top: thing.top });
  if ("number" in thing) return JSON.stringify({ number: thing.number });
  if ("face" in thing) return JSON.stringify({ face: thing.face });
  if ("net" in thing) return JSON.stringify({ net: thing.net });
  if ("cube" in thing) return cornerText(thing.cube);
  return JSON.stringify("side" in thing ? { side: thing.side } : { rows: thing.rows });
}

function readView(
  value: unknown,
  path: string,
  errors: SceneError[],
  taken: Set<string>,
  rows: Rows | undefined,
  deepest: number,
): View | undefined {
  const forms = [
    ["paint", ["id", "from", "paint"]],
    ["ask", ["id", "from", "ask"]],
    ["shows", ["id", "shows"]],
    ["top", ["id", "top"]],
  ] as const;
  const form = forms.find(([member]) => isObject(value) && Object.hasOwn(value, member));
  if (form === undefined) {
    errors.push({ path, message: "a view to paint, asked or given: paint, ask, shows or top" });
    return undefined;
  }
  const [kind, required] = form;
  const o = object(value, path, errors, required, kind === "shows" ? ["from", "label"] : ["label"]);
  if (o === undefined) return undefined;
  const before = errors.length;
  const read = readId(o.id, pointer(path, "id"), errors, taken);
  const id = read !== undefined && viewIdEnd.test(read) ? undefined : read;
  if (read !== undefined && id === undefined) {
    errors.push({
      path: pointer(path, "id"),
      message: "a view's ID, which ends in no two numbers",
    });
  }
  const label =
    o.label === undefined ? null : (readWords(o.label, pointer(path, "label"), errors) ?? null);
  if (kind === "paint" || kind === "ask") {
    const from = string(o.from, pointer(path, "from"), errors, froms, "a side or above");
    if (o[kind] !== true) errors.push({ path: pointer(path, kind), message: "true" });
    if (errors.length > before || id === undefined || from === undefined) return undefined;
    return kind === "paint"
      ? { id, from: from as From, paint: true, label }
      : { id, from: from as From, ask: true, label };
  }
  const from =
    o.from === undefined ? null : string(o.from, pointer(path, "from"), errors, sides, "a side");
  const picture = readPicture(o, path, errors, maxTower, deepest);
  if (kind === "shows" && from === null && o.label === undefined) {
    errors.push({ path, message: "a side named, or a label: a view given needs a caption" });
  }
  if (errors.length > before || id === undefined || picture === undefined || from === undefined) {
    return undefined;
  }
  const seenFrom = kind === "top" ? "top" : from;
  if (rows !== undefined && seenFrom !== null && !shows(picture, rows, seenFrom as From)) {
    errors.push({ path, message: `the building's view ${seen(seenFrom as From)}` });
    return undefined;
  }
  return { ...picture, id, from: from as From | null, label };
}

/** The member that says what a thing of the box is; a picture from a side where none does. */
const thingForms = ["top", "side", "rows", "number", "face", "net", "cube"] as const;

/** The form of a thing of the box, by the member that says what it is. */
function thingForm(item: unknown): (typeof thingForms)[number] | "shows" {
  const forms = thingForms;
  return forms.find((m) => isObject(item) && Object.hasOwn(item, m)) ?? "shows";
}

function readThing(
  item: unknown,
  at: string,
  errors: SceneError[],
  taken: Set<string>,
): Thing | undefined {
  const form = thingForm(item);
  if (form === "number") {
    // A card has no ID of its own: its number in figures is one, which no other ID can be.
    const o = object(item, at, errors, ["number"]);
    const n =
      o === undefined ? undefined : integer(o.number, pointer(at, "number"), errors, 0, maxCard);
    if (n === undefined) return undefined;
    taken.add(String(n));
    return { id: String(n), number: n };
  }
  if (form === "face") {
    // A square of the net has no ID of its own either: its face's is one.
    const o = object(item, at, errors, ["face"]);
    const face = o === undefined ? undefined : readId(o.face, pointer(at, "face"), errors, taken);
    return face === undefined ? undefined : { id: face, face };
  }
  const optional = form === "side" ? ["label"] : form === "rows" ? ["front"] : [];
  const o = object(item, at, errors, ["id", form], optional);
  if (o === undefined) return undefined;
  const before = errors.length;
  const id = readId(o.id, pointer(at, "id"), errors, taken);
  if (form === "side") {
    const side = string(o.side, pointer(at, "side"), errors, froms, "a side or above");
    const label =
      o.label === undefined ? null : (readWords(o.label, pointer(at, "label"), errors) ?? null);
    if (errors.length > before || id === undefined || side === undefined) return undefined;
    return { id, side: side as From, label };
  }
  if (form === "rows") {
    const rows = readTowers(o.rows, pointer(at, "rows"), errors);
    if (o.front !== undefined) string(o.front, pointer(at, "front"), errors, ["left"], "left");
    if (errors.length > before || id === undefined || rows === undefined) return undefined;
    return { id, rows, front: o.front === undefined ? null : "left" };
  }
  if (form === "net") {
    const net = readShape(o.net, pointer(at, "net"), errors);
    return id === undefined || net === undefined ? undefined : { id, net };
  }
  if (form === "cube") {
    const cube = readPainted(o.cube, pointer(at, "cube"), errors);
    return id === undefined || cube === undefined ? undefined : { id, cube };
  }
  const picture = readPicture(o, at, errors, maxColumn);
  return id === undefined || picture === undefined ? undefined : { ...picture, id };
}

function readBox(value: unknown, errors: SceneError[], words: Scene["words"]): Thing[] {
  const items = array(value, "/box", errors, 1, maxBox);
  if (items === undefined) return [];
  const taken = new Set<string>();
  const laid = new Set<string>();
  const box: Thing[] = [];
  items.forEach((item, i) => {
    const at = pointer("/box", i);
    const thing = readThing(item, at, errors, taken);
    if (thing === undefined) return;
    if ("side" in thing && thing.label === null && words[thing.side] === undefined) {
      errors.push({ path: at, message: `a label, or the words' caption "${thing.side}"` });
    }
    const text = thingText(thing);
    if (laid.has(text)) {
      errors.push({ path: at, message: "a thing unlike every other of the box" });
      return;
    }
    laid.add(text);
    box.push(thing);
  });
  return box;
}

function readRoom(value: unknown, errors: SceneError[]): RoomName[] {
  const items = array(value, "/room", errors, 1, maxRoom);
  if (items === undefined) return [];
  const room: RoomName[] = [];
  items.forEach((item, i) => {
    const at = pointer("/room", i);
    const name = string(item, at, errors, roomNames, "a side, above or the plan");
    if (name === undefined) return;
    if (room.includes(name as RoomName)) {
      const what = name === "plan" ? "the plan" : "this side";
      errors.push({ path: at, message: `${what} is given twice` });
      return;
    }
    room.push(name as RoomName);
  });
  return room;
}

function readAllWords(value: unknown, errors: SceneError[]): Scene["words"] {
  const o = object(value, "/words", errors, [], wordNames);
  if (o === undefined) return {};
  const words: Partial<Record<WordName, string>> = {};
  for (const name of wordNames) {
    if (o[name] === undefined) continue;
    const read = readWords(o[name], pointer("/words", name), errors);
    if (read !== undefined) words[name] = read;
  }
  return words;
}

function readGoal(value: unknown, errors: SceneError[]): Goal | undefined {
  const names = [
    ...["view", "side", "building", "count", "plan", "complete", ...diceGoals],
    ...["left", "missing", "lifted", "most", "net", "cube", "folded"],
    ...["painted", "sawn", ...trackGoals, "lying", "edge", "wrapped", "fewest", "built"],
    ...[...tankGoals, ...pairGoals, ...outsideGoals, ...cuboidGoals],
  ];
  const g = object(value, "/goal", errors, [], names);
  if (g === undefined) return undefined;
  const [name] = Object.keys(g);
  if (Object.keys(g).length !== 1) {
    errors.push({ path: "/goal", message: `one member: ${names.join(", ")}` });
    return undefined;
  }
  if (g.view !== undefined) {
    const from = string(g.view, "/goal/view", errors, froms, "a side or above");
    return from === undefined ? undefined : { view: from as From };
  }
  for (const named of ["side", "opposite"] as const) {
    if (g[named] === undefined) continue;
    const id = readName(g[named], pointer("/goal", named), errors);
    return id === undefined ? undefined : ({ [named]: id } as Goal);
  }
  if (g.complete !== undefined) return readComplete(g.complete, errors);
  if (g.lifted !== undefined) {
    const lifted = readLevels(g.lifted, "/goal/lifted", errors, maxHigh);
    return lifted === undefined ? undefined : { lifted };
  }
  if (g.folded !== undefined) return readFolded(g.folded, errors);
  if (g.lands !== undefined) return readLands(g.lands, errors);
  if (g.square !== undefined) {
    const square = readSquare(g.square, "/goal/square", errors);
    return square === undefined ? undefined : { square };
  }
  if (g.painted !== undefined) {
    const painted = integer(g.painted, "/goal/painted", errors, 0, maxPainted);
    return painted === undefined ? undefined : { painted };
  }
  if (g.edge !== undefined) {
    const edge = string(g.edge, "/goal/edge", errors, edgeNames, "inside or whole");
    return edge === undefined ? undefined : ({ edge } as EdgeGoal);
  }
  if (g.cubes !== undefined) {
    const cubes = string(g.cubes, "/goal/cubes", errors, pairNames, "first or second");
    return cubes === undefined ? undefined : ({ cubes } as PairGoal);
  }
  if (g.depth !== undefined) return readDepth(g.depth, errors);
  if (g.apart !== undefined) return readApart(g.apart, errors);
  if (g.opened !== undefined) return readOpened(g.opened, errors);
  if (g.over !== undefined) {
    const over = string(g.over, "/goal/over", errors, layings, layings.join(", "));
    return isLaying(over) ? { over } : undefined;
  }
  if (g.outside !== undefined) {
    const outside = string(g.outside, "/goal/outside", errors, outsides, "largest or smallest");
    return outside === undefined ? undefined : { outside: outside as Outside };
  }
  if (g.laid !== undefined) {
    const laid = integer(g.laid, "/goal/laid", errors, 1, maxHigh);
    return laid === undefined ? undefined : { laid };
  }
  if (g[name as string] !== true) {
    errors.push({ path: pointer("/goal", name as string), message: "true" });
    return undefined;
  }
  return { [name as "building"]: true };
}

/** A wall the goal asks, of a length and a height, or a building beside's by its ID. */
function readComplete(value: unknown, errors: SceneError[]): Goal | undefined {
  const path = "/goal/complete";
  if (isObject(value) && Object.hasOwn(value, "to")) {
    const o = object(value, path, errors, ["to"]);
    const to = o === undefined ? undefined : readName(o.to, pointer(path, "to"), errors);
    return to === undefined ? undefined : { complete: { to } };
  }
  const o = object(value, path, errors, ["length", "height"]);
  if (o === undefined) return undefined;
  const length = integer(o.length, pointer(path, "length"), errors, 1, maxPlaces);
  const height = integer(o.height, pointer(path, "height"), errors, 1, maxWall);
  return length === undefined || height === undefined
    ? undefined
    : { complete: { length, height } };
}

/** The side or above a view given is seen from; null where the scene does not name it. */
const fromOf = (view: View): From | null => ("top" in view ? "top" : view.from);

/**
 * The things of the box that answer the goal: the picture of the building's view from its side;
 * the side the view it names is seen from; the building that gives every view of the scene. The
 * error names what the box lacks, or that two things answer.
 */
function answerOf(
  goal: Goal,
  rows: Rows | null,
  views: readonly View[],
  box: readonly Thing[],
): NonNullable<Scene["answer"]> | { readonly error: string } {
  let things: Thing[];
  let lacks: string;
  if ("view" in goal) {
    things = rows === null ? [] : box.filter((t) => shows(t, rows, goal.view));
    lacks = `a picture of the building's view ${seen(goal.view)}`;
  } else if ("side" in goal) {
    const view = views.find((v) => v.id === goal.side);
    const columns = view !== undefined && "shows" in view ? JSON.stringify(view.shows) : "";
    things = box.filter(
      (t) =>
        rows !== null &&
        "side" in t &&
        t.side !== "top" &&
        JSON.stringify(sideView(rows, t.side)) === columns,
    );
    lacks = `the side the view "${goal.side}" is seen from`;
  } else {
    things = box.filter((t) => "rows" in t && views.every((v) => givesView(t.rows, v)));
    lacks = "a building that gives every view";
  }
  const [thing] = things;
  if (thing === undefined) return { error: lacks };
  if (things.length > 1) {
    return {
      error: `one thing alone that answers the goal, not ${things.map((t) => t.id).join(" and ")}`,
    };
  }
  if ("rows" in thing) {
    const made = views.map((v) => [v.id, makersOf(thing.rows, fromOf(v) as From)] as const);
    return { thing: thing.id, value: null, witness: { views: Object.fromEntries(made) } };
  }
  const from = "side" in thing ? thing.side : "view" in goal ? goal.view : "top";
  return { thing: thing.id, value: null, witness: makersOf(rows as Rows, from) };
}

/**
 * What answers a goal of the count: the card of how many cubes there are, or of how many make the
 * row a wall, with the wall; nothing for the plan, whose box needs a card of each tower's height.
 * The error names what cannot be.
 */
function countedOf(
  goal: Goal,
  rows: Rows,
  beside: readonly Building[],
  box: readonly Thing[],
): { readonly answer: Scene["answer"]; readonly wall: Wall | null } | SceneError {
  const cards = cardsOf(box);
  if ("plan" in goal) return planError(rows, cards) ?? { answer: null, wall: null };
  if ("count" in goal) {
    const counted = countOf(rows, beside, cards);
    return "path" in counted ? counted : { answer: counted, wall: null };
  }
  const made = wallOf((goal as { complete: Wall }).complete, rows, beside, cards, maxCubes);
  return "path" in made ? made : { answer: made.counted, wall: made.wall };
}

/**
 * What a scene that gives the plan in place of the building drawn may not lay: a building beside,
 * the ground, a look, which turns a building drawn, and room for the plan, which it lays already;
 * nor ask a goal of the count, the plan or a wall, whose showings lay their cubes on a building
 * drawn in depth.
 */
function planGivenErrors(
  o: Readonly<Record<string, unknown>>,
  room: readonly RoomName[],
  goal: Goal | null,
): SceneError[] {
  const errors: SceneError[] = ["beside", "ground", "look"]
    .filter((member) => member in o)
    .map((member) => ({
      path: `/${member}`,
      message: "none: the plan given stands for the building drawn",
    }));
  if (room.includes("plan")) {
    errors.push({ path: "/room", message: "no room for the plan: the plan given lays it" });
  }
  if (goal !== null && ("count" in goal || "plan" in goal || "complete" in goal)) {
    errors.push({ path: "/goal", message: "a goal of a view or a side, beside the plan given" });
  }
  return errors;
}

/**
 * The most cubes two views of one building allow, each place as many as the lower of its two
 * columns, the building given by its towers — the views from the front or the back and from the
 * left or the right; or what the scene lacks.
 */
function mostOf(
  views: readonly View[],
  box: readonly Thing[],
): NonNullable<Scene["answer"]> | SceneError {
  const shown = (...names: readonly From[]) =>
    views.flatMap((v) =>
      "shows" in v && v.from !== null && names.includes(v.from)
        ? [v.from === names[0] ? v.shows : [...v.shows].reverse()]
        : [],
    )[0];
  // Columns by the places from the left, and by the rows from the back.
  const places = shown("front", "back");
  const rows = shown("left", "right");
  if (views.length !== 2 || places === undefined || rows === undefined) {
    return {
      path: "/views",
      message: "two views given, one from the front or the back, one from the left or the right",
    };
  }
  if (rows.length > maxRows) {
    return { path: "/views", message: `a view of ${maxRows} rows at most from a side` };
  }
  if (Math.max(...places) !== Math.max(...rows) || Math.max(...rows) === 0) {
    return { path: "/views", message: "two views of one building: their tallest columns alike" };
  }
  const most = rows.map((row) => places.map((place) => Math.min(row, place)));
  const value = most.flat().reduce((sum, n) => sum + n, 0);
  const card = cardOf(cardsOf(box), value, "the most cubes");
  return "path" in card ? card : { thing: card.id, value, witness: { most } };
}

/**
 * What answers a goal of a net: the square across from the one named, or the cube its colours
 * make; or what the scene lacks.
 */
function nettedOf(
  goal: { readonly opposite: string } | { readonly cube: true },
  net: Net,
  box: readonly Thing[],
): NonNullable<Scene["answer"]> | SceneError {
  if (doubled(net) !== null) {
    return { path: "/net/rows", message: "a net: six squares that land on six faces" };
  }
  // The faces as the cube beside the sheet lays them, where a learner folds it from its bottom.
  const { faces } = foldingOf(net) ?? rolled(net, 0, "top");
  const witness = {
    faces: Object.fromEntries(net.squares.map((s, i) => [s.id, faces[i] as CubeFace])),
  };
  const answers = (things: readonly Thing[], what: string) => {
    const [thing, other] = things;
    if (thing === undefined) return { path: "/box", message: what };
    return other === undefined
      ? { thing: thing.id, value: null, witness }
      : { path: "/box", message: `${what} alone, not ${thing.id} and ${other.id}` };
  };
  if ("opposite" in goal) {
    if (!net.squares.some((s) => s.id === goal.opposite)) {
      return { path: "/goal/opposite", message: "a face of the net" };
    }
    const across = acrossFrom(net, goal.opposite)?.id;
    return answers(
      box.filter((t) => "face" in t && t.face === across),
      "the face across from the one asked",
    );
  }
  if (net.bottom !== null) {
    return { path: "/net/bottom", message: "none: the cube is told from the net alone" };
  }
  if (net.squares.some((s) => colorOf(s) === null)) {
    return { path: "/net/faces", message: "six colours, for the goal cube" };
  }
  return answers(
    box.filter((t) => "cube" in t && makes(net, t.cube)),
    "a cube the net makes",
  );
}

/** The one shape of the box that folds into a cube, with the squares that land together in others. */
function foldsOf(box: readonly Thing[]): NonNullable<Scene["answer"]> | SceneError {
  const shapes = box.flatMap((t) => ("net" in t ? [{ id: t.id, twice: doubled(t.net) }] : []));
  const nets = shapes.filter((s) => s.twice === null);
  const [net] = nets;
  if (net === undefined || nets.length > 1) {
    return { path: "/box", message: `one shape that folds into a cube, not ${nets.length}` };
  }
  const over = shapes.flatMap(({ id, twice }) =>
    twice === null ? [] : [[id, [twice[0] + 1, twice[1] + 1] as const] as const],
  );
  return { thing: net.id, value: null, witness: { over: Object.fromEntries(over) } };
}

/**
 * What a goal of a step, which the state alone meets and no thing answers, lacks in its scene, or
 * null; undefined for a goal of any other kind.
 */
function stepError(
  goal: Goal,
  { tank, pair, cuboid }: Pick<Scene, "tank" | "pair" | "cuboid">,
): SceneError | null | undefined {
  if ("sunk" in goal) return tank?.after === null ? noStone("sunk") : null;
  if ("wrapped" in goal || "out" in goal || "built" in goal) return null;
  if ("best" in goal || "opened" in goal) return cuboidStepError(cuboid);
  if ("apart" in goal || "laid" in goal) return pair === null ? null : pairStepError(goal, pair);
  return undefined;
}

/** What answers a goal of a number or a thing on a scene that lays one thing alone. */
function aloneAnswer(
  goal: Goal,
  {
    block,
    net,
    tower,
    tank,
    pair,
    cuboid,
  }: Pick<Scene, "block" | "net" | "tower" | "tank" | "pair" | "cuboid">,
  box: readonly Thing[],
): NonNullable<Scene["answer"]> | SceneError {
  const cards = cardsOf(box);
  if (block !== null && "painted" in goal) {
    return block.paint.length === 0
      ? { path: "/block", message: 'the member "paint" is missing: the goal painted asks of it' }
      : paintedCount(goal, block, block.cubes, block.paint, cards);
  }
  if (block !== null && "edge" in goal) return edgeOf(goal, block, cards);
  if (block !== null) return blockedOf(goal as BlockGoal, block, cards);
  if (tank !== null) return tankedOf(goal as TankGoal, tank, cards);
  if (pair !== null) return pairedOf(goal as { fits: true }, pair, cards);
  if (cuboid !== null) return crossedOf(goal as CuboidGoal, cuboid, cards);
  if (net !== null) return nettedOf(goal as { cube: true }, net, box);
  return tower === null ? foldsOf(box) : lyingOf(tower, cards);
}

/** The squares and the cubes of the box, which stand beside a net of theirs alone. */
function netThingErrors(box: readonly Thing[], net: Net | null): SceneError[] {
  const own = new Set(net?.squares.map((s) => s.id));
  const painted = new Set(net?.squares.map(colorOf));
  return box.flatMap((thing) => {
    if ("face" in thing && !own.has(thing.face)) {
      return [{ path: "/box", message: `a face of the net, not "${thing.face}"` }];
    }
    // A square that shows nothing is like every other among the options.
    if ("face" in thing && net?.squares.every((s) => s.look === null)) {
      return [{ path: "/box", message: "no face of a net whose squares show nothing" }];
    }
    if (
      "cube" in thing &&
      ![thing.cube.top, thing.cube.front, thing.cube.right].every((c) => painted.has(c))
    ) {
      return [{ path: "/box", message: `colours of the net on the cube "${thing.id}"` }];
    }
    return [];
  });
}

/** The members of a building and its views, which a scene of dice lays none of. */
const buildingMembers = [
  ...["building", "beside", "ground", "plan", "views", "look", "room", "build"],
] as const;
const diceMembers = ["dice", "faces", "track", "suppose"] as const;

/** What a scene may lay alone in place of a building, but dice. */
type Alone = (typeof aloneMembers)[number] | "shapes";
const aloneMembers = ["block", "net", "tower", "tank", "pair", "cuboid"] as const;

/** What a scene of a block, of a net or of shapes that may fold may not lay beside it. */
function aloneErrors(
  o: Readonly<Record<string, unknown>>,
  alone: Alone,
  goal: Goal | null,
): SceneError[] {
  const what = {
    block: "a block of cubes",
    net: "a net",
    tower: "a tower of dice",
    tank: "a tank of water",
    pair: "two blocks",
    cuboid: "a closed box",
    shapes: "shapes to choose among",
  }[alone];
  const others = aloneMembers.filter((member) => member !== alone);
  // A painted block takes a supposition, which tints its cubes, and so do two blocks, copies of one,
  // and a box whose faces a learner lays flat, a way over it.
  const { block, cuboid } = o;
  const paint = isObject(block) && (block.paint !== undefined || block.bare !== undefined);
  const painted =
    alone === "pair" ||
    (alone === "block" && paint) ||
    (alone === "cuboid" && isObject(cuboid) && cuboid.flat !== undefined);
  const errors: SceneError[] = [...buildingMembers, ...diceMembers, ...others]
    .filter((member) => member in o && !(painted && member === "suppose"))
    .map((member) => ({ path: `/${member}`, message: `none: the scene lays ${what} alone` }));
  if (painted && o.suppose !== undefined && o.suppose !== true) {
    errors.push({ path: "/suppose", message: "true" });
  }
  const goals: readonly string[] = {
    block: isObject(block) && block.bare !== undefined ? bareGoals : blockGoals,
    net: netGoals,
    tower: ["lying"],
    tank: tankGoals,
    pair: pairGoals,
    cuboid: cuboidGoals,
    shapes: ["net"],
  }[alone];
  if (goal !== null && !goals.some((name) => name in goal)) {
    errors.push({ path: "/goal", message: `a goal of ${what}: ${goals.join(", ")}` });
  }
  return errors;
}

/** What a goal of a block, of a net, of a track or of a tower asks of a scene that lays none. */
function placeErrors(o: Readonly<Record<string, unknown>>, goal: Goal | null): SceneError[] {
  const needs = {
    left: "block",
    missing: "block",
    lifted: "block",
    cube: "net",
    folded: "net",
    painted: "block",
    sawn: "block",
    lying: "tower",
    edge: "block",
    wrapped: "block",
    fewest: "build",
    built: "build",
    ...Object.fromEntries(trackGoals.map((name) => [name, "track"])),
    ...Object.fromEntries(tankGoals.map((name) => [name, "tank"])),
    ...Object.fromEntries(pairGoals.map((name) => [name, "pair"])),
    ...Object.fromEntries(cuboidGoals.map((name) => [name, "cuboid"])),
  };
  return Object.entries(needs).flatMap(([name, member]) =>
    goal !== null && name in goal && o[member] === undefined
      ? [{ path: "", message: `the member "${member}" is missing: the goal ${name} asks of it` }]
      : [],
  );
}

/**
 * The dice, their flat faces and the supposition a scene of dice lays, or none on a scene of a
 * building, where the dice, a goal of dice, a flat face or a supposition is missing what it needs.
 */
function readDiceMembers(
  o: Readonly<Record<string, unknown>>,
  goal: Goal | null,
  errors: SceneError[],
): Pick<Scene, "dice" | "faces" | "track" | "suppose"> {
  const missing = (member: string, why: string) =>
    errors.push({ path: "", message: `the member "${member}" is missing: ${why}` });
  const ofDice = o.dice !== undefined;
  if (ofDice) {
    for (const member of buildingMembers.filter((m) => m in o)) {
      errors.push({
        path: `/${member}`,
        message: "no building, views or room: the scene lays dice",
      });
    }
    const [what, goals] =
      o.track === undefined ? (["dice", diceGoals] as const) : (["a track", trackGoals] as const);
    if (goal !== null && !goals.some((name) => name in goal)) {
      errors.push({ path: "/goal", message: `a goal of ${what}: ${goals.join(", ")}` });
    }
  } else if (goal !== null && diceGoals.some((name) => name in goal)) {
    missing("dice", "the goal reads their faces");
  }
  if (!ofDice && o.faces !== undefined) missing("dice", "a flat face is a die's");
  if (!ofDice && o.track !== undefined) missing("dice", "a die rolls along the track");
  if (o.suppose !== undefined && o.suppose !== true) {
    errors.push({ path: "/suppose", message: "true" });
  }
  const builds = o.build !== undefined;
  if (o.suppose === true && o.faces === undefined && o.track === undefined && !builds)
    missing("faces", "a supposition lays dots on one");
  if (!ofDice) return { dice: [], faces: [], track: null, suppose: builds && o.suppose === true };
  const taken = new Set<string>();
  const dice = readDice(o.dice, errors, taken);
  const laid = (Array.isArray(o.dice) ? o.dice : []).map((d) => (isObject(d) ? d.id : undefined));
  const refused = (id: string) => laid.includes(id) && !dice.some((d) => d.id === id);
  const faces = o.faces === undefined ? [] : readFaces(o.faces, errors, taken, dice, refused);
  if (goal !== null && "opposite" in goal) {
    const face = faces.find((f) => f.id === goal.opposite);
    const named = (Array.isArray(o.faces) ? o.faces : []).some(
      (f) => isObject(f) && f.id === goal.opposite,
    );
    if (face === undefined && !named) {
      errors.push({ path: "/goal/opposite", message: "a flat face of the scene" });
    } else if (face?.dots === true) {
      errors.push({ path: "/goal/opposite", message: 'a flat face with "?": its dots are asked' });
    }
  }
  const track = o.track === undefined ? null : readRolling(o, dice, errors);
  return { dice, faces, track, suppose: o.suppose === true };
}

/**
 * The track of a scene of dice: one die rolls along it, in view, no part of the track in its ID.
 */
function readRolling(
  o: Readonly<Record<string, unknown>>,
  dice: readonly Die[],
  errors: SceneError[],
): Track | null {
  const [die] = dice;
  if (Array.isArray(o.dice) && (o.dice.length > 1 || (die !== undefined && !inView(die)))) {
    errors.push({ path: "/dice", message: "one die in view, which rolls along the track" });
  } else if (die !== undefined && trackIdRefused.test(die.id)) {
    errors.push({ path: "/dice/0/id", message: "an ID that begins with no track or roll" });
  }
  return readTrack(o.track, errors, die !== undefined && inView(die) ? die : undefined) ?? null;
}

/**
 * A scene of the kind, or every error it names. A view or a side of the box with no label of its
 * own takes its caption from the scene's words, which must give it; a goal needs the row of options, and
 * exactly one of its things that answers it. The goal of a building lays no building: its views,
 * each given from a side named or from above, stand for it. The view the eye's view is laid beside
 * is a view given from a side of the building the scene lays. The count and the plan rest on the
 * ground the statement names, the plan on a scene that lays it, and every number a goal asks on a
 * card of the box. A scene of dice, of a block of cubes, of a net or of shapes that may fold lays
 * no building and asks a goal of its own alone.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  const members = ["building", "beside", "ground", "plan", "views", "box", "words", "room"];
  const more = [...diceMembers, "look", "goal", "build", ...aloneMembers];
  const o = object(input, "", errors, [], [...members, ...more]);
  if (o === undefined) return { ok: false, errors };
  const asked = isObject(o.goal) ? o.goal : {};
  const alone: Alone | null =
    aloneMembers.find((member) => o[member] !== undefined) ??
    (asked.net === true && o.dice === undefined ? "shapes" : null);
  const ofDice = alone === null && o.dice !== undefined;
  const ofViews =
    alone === null &&
    !ofDice &&
    (o.build !== undefined || viewsGoals.some((name: string) => asked[name] === true));
  const noBuilding = ofDice || ofViews || alone !== null;
  let rows: Rows | null | undefined = null;
  let label: string | null = null;
  if (ofViews) {
    for (const member of ["building", "beside", "ground", "plan"].filter((m) => m in o)) {
      errors.push({
        path: `/${member}`,
        message:
          asked.building === true
            ? "no building: the goal asks which building it is"
            : "no building: the views tell it",
      });
    }
  } else if (!noBuilding) {
    const building =
      o.building === undefined ? undefined : readBuilding(o.building, "/building", errors, null);
    rows = building?.rows;
    label = building?.label ?? null;
    if (o.building === undefined) {
      errors.push({ path: "", message: 'the member "building" is missing' });
    }
  }
  const beside = o.beside === undefined || noBuilding ? [] : readBeside(o.beside, errors);
  if (o.plan !== undefined && o.plan !== true && o.plan !== "given" && !ofDice && alone === null)
    errors.push({ path: "/plan", message: 'true, or "given"' });
  const plan = o.plan === true && !noBuilding;
  const planGiven = o.plan === "given" && !noBuilding;
  // The ground of a plan given is refused as it stands, and nothing of it is read.
  const ground =
    o.ground === undefined || noBuilding || planGiven
      ? null
      : (readGround(o.ground, errors) ?? null);
  const views: View[] = [];
  const captions: [View, string][] = [];
  if (o.views !== undefined && !ofDice && alone === null) {
    const taken = new Set<string>();
    (array(o.views, "/views", errors, 1, maxViews) ?? []).forEach((item, i) => {
      const view = readView(
        item,
        pointer("/views", i),
        errors,
        taken,
        rows ?? undefined,
        o.build === undefined ? maxRows : maxFloor,
      );
      if (view === undefined) return;
      views.push(view);
      captions.push([view, pointer("/views", i)]);
    });
  }
  const words = o.words === undefined ? {} : readAllWords(o.words, errors);
  const box = o.box === undefined ? [] : readBox(o.box, errors, words);
  const room = o.room === undefined || ofDice || alone !== null ? [] : readRoom(o.room, errors);
  const block = o.block === undefined ? null : (readBlock(o.block, errors) ?? null);
  const net = o.net === undefined || alone === "block" ? null : (readNet(o.net, errors) ?? null);
  const tower = alone === "tower" ? (readTower(o.tower, errors) ?? null) : null;
  const tank = alone === "tank" ? (readTank(o.tank, errors) ?? null) : null;
  const pair = alone === "pair" ? (readPair(o.pair, errors) ?? null) : null;
  const cuboid = alone === "cuboid" ? (readCuboid(o.cuboid, errors) ?? null) : null;
  if (o.build !== undefined && o.build !== true) errors.push({ path: "/build", message: "true" });
  for (const [view, path] of captions) {
    const from = fromOf(view);
    if (view.label === null && from !== null && words[from] === undefined) {
      errors.push({ path, message: `a label, or the words' caption "${from}"` });
    }
    if (ofViews && ("paint" in view || "ask" in view || from === null)) {
      errors.push({ path, message: "a view given from a side named or from above" });
    }
  }
  if (ofViews && o.views === undefined) {
    errors.push({ path: "", message: 'the member "views" is missing: the building gives them' });
  }
  // A view the scene lays but the reading refused has its own error, and no other for naming it.
  const laid = (Array.isArray(o.views) ? o.views : []).map((v) => (isObject(v) ? v.id : undefined));
  const refused = (id: string) => laid.includes(id) && !views.some((v) => v.id === id);
  let look: string | null = null;
  if (o.look !== undefined && !ofDice && alone === null) {
    const id = readName(o.look, "/look", errors);
    const view = views.find((v) => v.id === id);
    if (id !== undefined && !refused(id)) {
      if (ofViews || view === undefined || !("shows" in view)) {
        errors.push({ path: "/look", message: "a view given from a side, of the building laid" });
      } else look = id;
    }
  }
  const goal = o.goal === undefined ? null : (readGoal(o.goal, errors) ?? null);
  // On a scene that lays one thing alone a supposition is its painted block's.
  const none = { dice: [], faces: [], track: null, suppose: o.suppose === true };
  const { dice, faces, track, suppose } = alone === null ? readDiceMembers(o, goal, errors) : none;
  errors.push(...(alone === null ? placeErrors(o, goal) : aloneErrors(o, alone, goal)));
  if (block !== null && block.paint.length > 0 && suppose && nearTint.includes(block.color)) {
    const message = `none beside ${block.color} paint, which its amber tint would read as`;
    errors.push({ path: "/suppose", message });
  }
  // A net the reading refused has its own errors, and none for the squares that name its faces.
  if (o.net === undefined || net !== null) errors.push(...netThingErrors(box, net));
  if (goal !== null && "side" in goal && !refused(goal.side) && !ofDice && alone === null) {
    const view = views.find((v) => v.id === goal.side);
    if (view === undefined || !("shows" in view) || view.from !== null) {
      errors.push({
        path: "/goal/side",
        message: "a view given from a side the scene does not name",
      });
    }
  }
  const ofBuild = goal !== null && buildGoals.some((name) => name in goal);
  if (ofViews && o.build !== undefined && goal !== null && !ofBuild) {
    errors.push({ path: "/goal", message: `a goal of what is built: ${buildGoals.join(", ")}` });
  }
  if (o.goal !== undefined && o.box === undefined) {
    errors.push({
      path: "",
      message: 'the member "box" is missing: a goal\'s answer is a thing of it',
    });
  }
  const missing = (member: string, why: string) =>
    errors.push({ path: "", message: `the member "${member}" is missing: ${why}` });
  if (plan && o.ground === undefined) missing("ground", "the plan frames it");
  const ofTowers = !ofDice && alone === null;
  if (goal !== null && "count" in goal && o.ground === undefined && ofTowers) {
    missing("ground", "the count rests on it");
  }
  const ofOutside = goal !== null && ("surface" in goal || "outside" in goal);
  if (ofOutside && ofTowers && !ofViews) {
    if (o.ground === undefined && !planGiven) missing("ground", "the outside is counted on it");
    if (beside.length > 0) {
      errors.push({ path: "/beside", message: "none: the goal asks the outside of one building" });
    }
  }
  if (goal !== null && "plan" in goal && !plan && ofTowers && !planGiven)
    missing("plan", "the goal asks it filled");
  if (planGiven) errors.push(...planGivenErrors(o, room, goal));
  if (rows !== null && rows !== undefined && ground !== null) {
    errors.push(...groundErrors(ground, rows, beside));
  }
  if (pair !== null && suppose) {
    const lacks = copiesError(pair);
    if (lacks !== null) errors.push(lacks);
  }
  if (errors.length > 0 || rows === undefined) return { ok: false, errors };
  const told = o.build === undefined ? null : readBuild(views);
  if (told !== null && "path" in told) return { ok: false, errors: [told] };
  let answer: Scene["answer"] = null;
  let wall: Wall | null = null;
  const lacksOfStep = goal === null ? undefined : stepError(goal, { tank, pair, cuboid });
  if (lacksOfStep !== undefined) {
    if (lacksOfStep !== null) return { ok: false, errors: [lacksOfStep] };
  } else if (goal !== null && "lifted" in goal && block !== null) {
    const lacks = liftedError(goal, block);
    if (lacks !== null) return { ok: false, errors: [lacks] };
  } else if (goal !== null && "folded" in goal && net !== null) {
    const lacks = foldedError(goal, net);
    if (lacks !== null) return { ok: false, errors: [lacks] };
  } else if (goal !== null && "sawn" in goal && block !== null) {
    if (!block.saw) {
      const message = 'the member "saw" is missing: the goal sawn asks of it';
      return { ok: false, errors: [{ path: "/block", message }] };
    }
  } else if (goal !== null && "square" in goal && track !== null) {
    const lacks = squareError(goal.square, "/goal/square", track);
    if (lacks !== null) return { ok: false, errors: [lacks] };
  } else if (goal !== null && alone !== null) {
    const found = aloneAnswer(goal, { block, net, tower, tank, pair, cuboid }, box);
    if ("path" in found) return { ok: false, errors: [found] };
    answer = found;
  } else if (goal !== null && ("fewest" in goal || "most" in goal)) {
    const found = told === null ? mostOf(views, box) : builtOf(goal, told, cardsOf(box));
    if ("path" in found) return { ok: false, errors: [found] };
    answer = found;
  } else if (goal !== null && ofDice) {
    const found =
      track === null
        ? dottedOf(goal as DiceGoal, dice, faces, cardsOf(box), maxDotted)
        : trackedOf(goal as TrackGoal, track, cardsOf(box), maxBuilt);
    if ("path" in found) return { ok: false, errors: [found] };
    answer = found;
  } else if (
    goal !== null &&
    rows !== null &&
    ("count" in goal || "plan" in goal || "complete" in goal)
  ) {
    const found = countedOf(goal, rows, beside, box);
    if ("path" in found) return { ok: false, errors: [found] };
    ({ answer, wall } = found);
  } else if (goal !== null && rows !== null && ("surface" in goal || "outside" in goal)) {
    const found = outerOf(goal, rows, cardsOf(box));
    if ("path" in found) return { ok: false, errors: [found] };
    answer = found;
  } else if (goal !== null) {
    const found = answerOf(goal, rows, views, box);
    if ("error" in found) return { ok: false, errors: [{ path: "/box", message: found.error }] };
    answer = found;
  }
  const scene = {
    rows,
    label,
    beside,
    ground,
    plan,
    planGiven,
    views,
    box,
    words,
    room,
    look,
    goal,
    wall,
  };
  const own = { dice, faces, track, tower, suppose, block, net, build: told, tank, pair, cuboid };
  return { ok: true, scene: { ...scene, ...own, answer } };
}

/**
 * The most a square of the plan may be written: grade 1's tallest tower, or the building's own
 * tallest past it, so that a card of 5 is no height on a building of grade 1, as its lesson says,
 * and a plan of five squares beside cards of 1 to 5 keeps within the kind's limit of states.
 */
export const planMost = (scene: Pick<Scene, "rows">): number =>
  Math.max(planTower, ...(scene.rows ?? []).flat());
