// The table of the pictures of logic that take the panel whole — ties between tellers, and the cases
// a sentence heard crosses out —, and what the kind asks of whichever a scene gives: each under its
// name in the scene, in a move and in a state. A picture is its own module; the kind and the widget
// reach it here alone.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Played, SceneError } from "../../cores/kind.js";
import type { Picture, PictureGoal, PicturePart } from "./alone.js";
import { HEARD, type HeardGoal, type HeardOptions, heardPicture } from "./heard.js";
import { TIES, type TiesGoal, type TiesOptions, tiesPicture } from "./ties.js";

const table = { [TIES]: tiesPicture, [HEARD]: heardPicture } as const;

export type PictureName = keyof typeof table;
export const pictureNames = Object.keys(table) as readonly PictureName[];

/** The goals of tellers that ties ask too, whose schema the kind's own gives. */
const shared: Readonly<Record<PictureName, readonly string[]>> = {
  [TIES]: ["which", "how-many"],
  [HEARD]: [],
};

interface Read<Name extends PictureName, Options, Goal> {
  readonly name: Name;
  readonly options: Options;
  readonly goal: Goal | null;
}

/** The picture a scene gives, with its goal answered. */
export type Alone =
  Read<typeof TIES, TiesOptions, TiesGoal> | Read<typeof HEARD, HeardOptions, HeardGoal>;

// Each picture reads what its own module made, which the name alone pairs.
const pictureOf = (name: PictureName): Picture<unknown, PictureGoal> =>
  table[name] as unknown as Picture<unknown, PictureGoal>;

/** The names of the goals a picture takes. */
export const goalsAlone = (name: PictureName): readonly string[] => [
  ...Object.keys(pictureOf(name).schema.goals),
  ...shared[name],
];

/** The picture of a scene and its goal, or undefined with its errors added. */
export function readAlone(
  name: PictureName,
  value: unknown,
  goal: unknown,
  errors: SceneError[],
): Alone | undefined {
  const picture = pictureOf(name);
  const options = picture.read(value, `/${name}`, errors);
  if (options === undefined) return undefined;
  if (goal === undefined) return { name, options, goal: null } as Alone;
  const members = isObject(goal) ? Object.entries(goal) : [];
  const [asks, asked] = members[0] ?? ["", undefined];
  if (members.length !== 1 || !goalsAlone(name).includes(asks)) {
    errors.push({ path: "/goal", message: `one goal of ${goalsAlone(name).join(", ")}` });
    return undefined;
  }
  const read = picture.readGoal(asks, asked, options, errors);
  return read === undefined ? undefined : ({ name, options, goal: read } as Alone);
}

/** What a state or a move holds of the picture. */
const memberOf = (name: PictureName, value: unknown): Json =>
  isObject(value) && Object.hasOwn(value, name) ? (value[name] as Json) : null;

export type Held = { readonly [name in PictureName]?: Json };

/** A move on a picture, under its name. */
export type LaidMove = { [name in PictureName]: { readonly [only in name]: Json } }[PictureName];

/** A move of a picture, as the kind plays it. */
export const laidMove = (name: PictureName, move: Json): LaidMove => ({ [name]: move }) as LaidMove;

export const startAlone = ({ name, options }: Alone): Held => ({
  [name]: pictureOf(name).start(options),
});

export function playAlone(
  { name, options, goal }: Alone,
  state: unknown,
  move: unknown,
): Played<Held> {
  if (!isObject(move) || Object.keys(move).length !== 1) return { ok: false, reason: "not-a-move" };
  if (!Object.hasOwn(move, name)) return { ok: false, reason: "op-not-in-scene" };
  const held = memberOf(name, state);
  const played = pictureOf(name).play(options, goal, held, memberOf(name, move));
  return played.ok ? { ok: true, state: { [name]: played.state } } : played;
}

export const movesAlone = ({ name, options, goal }: Alone, state: unknown): readonly LaidMove[] =>
  pictureOf(name)
    .moves(options, goal, memberOf(name, state))
    .map((move) => laidMove(name, move));

export const meetsAlone = ({ name, options, goal }: Alone, state: unknown): boolean =>
  goal !== null && pictureOf(name).meets(options, goal, memberOf(name, state));

export const graphAlone = ({ name, options, goal }: Alone, state: unknown): Held => ({
  [name]: pictureOf(name).graph(options, goal, memberOf(name, state)),
});

export const askAlone = ({ goal }: Alone): Ask<never> => goal?.ask ?? { key: "fewest" };

export const partsAlone = ({ name, options, goal }: Alone): readonly PicturePart[] =>
  pictureOf(name).parts(options, goal);

/** The states the solver lays on its way to the goal, the last the answer; none with no goal. */
export const stepsAlone = ({ name, goal }: Alone): readonly Held[] =>
  (goal?.steps ?? []).map((step) => ({ [name]: step }));

/** What the kind's schema says of a picture, in its scene, in a move and in a state, and its goals. */
export const schemaAlone = (name: PictureName) => pictureOf(name).schema;
