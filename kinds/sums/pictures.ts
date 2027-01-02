// The table of the pictures of sums that take the panel whole — weights, window and tally —, and
// what the kind asks of whichever a scene gives: each under its name in the scene, in a move and in
// a state. A picture is its own module; the kind and the widget reach it here alone.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Played, SceneError } from "../../cores/kind.js";
import type { Picture, PictureGoal, PicturePart, Schema } from "./alone.js";
import { TALLY, type TallyGoal, type TallyOptions, tally } from "./tally.js";
import { WEIGHTS, type WeightsGoal, type WeightsOptions, weights } from "./weights.js";
import { WINDOW, type WindowGoal, type WindowOptions, window } from "./window.js";

const table = { [WEIGHTS]: weights, [WINDOW]: window, [TALLY]: tally } as const;

export type PictureName = keyof typeof table;
export const pictureNames = Object.keys(table) as readonly PictureName[];

interface Read<Name extends PictureName, Options, Goal> {
  readonly name: Name;
  readonly options: Options;
  readonly goal: Goal | null;
}

/** The picture a scene gives, with its goal answered. */
export type Alone =
  | Read<typeof WEIGHTS, WeightsOptions, WeightsGoal>
  | Read<typeof WINDOW, WindowOptions, WindowGoal>
  | Read<typeof TALLY, TallyOptions, TallyGoal>;

// Each picture reads what its own module made, which the name alone pairs.
const pictureOf = (name: PictureName): Picture<unknown, PictureGoal> =>
  table[name] as unknown as Picture<unknown, PictureGoal>;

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
  if (members.length !== 1 || !picture.goals.includes(asks)) {
    errors.push({ path: "/goal", message: `one goal of ${picture.goals.join(", ")}` });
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
export type Laid = { [name in PictureName]: { readonly [only in name]: Json } }[PictureName];

/** A move of a picture, as the kind plays it. */
export const laid = (name: PictureName, move: Json): Laid => ({ [name]: move }) as Laid;

export const startAlone = ({ name, options, goal }: Alone): Held => ({
  [name]: pictureOf(name).start(options, goal),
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

export const movesAlone = ({ name, options, goal }: Alone, state: unknown): readonly Laid[] =>
  pictureOf(name)
    .moves(options, goal, memberOf(name, state))
    .map((move) => laid(name, move));

export const meetsAlone = ({ name, options, goal }: Alone, state: unknown): boolean =>
  goal !== null && pictureOf(name).meets(options, goal, memberOf(name, state));

export const graphAlone = ({ name, options, goal }: Alone, state: unknown): Held => ({
  [name]: pictureOf(name).graph(options, goal, memberOf(name, state)),
});

export const askAlone = ({ goal }: Alone): Ask<never> => goal?.ask ?? { key: "fewest" };

export const partsAlone = ({ name, options, goal }: Alone): readonly PicturePart[] =>
  pictureOf(name).parts(options, goal);

export const trayAlone = ({ name, options }: Alone): readonly number[] | null =>
  pictureOf(name).tray(options);

export const offeredAlone = ({ name, options, goal }: Alone): readonly string[] =>
  pictureOf(name).offered(options, goal);

/** The names of the goals a picture takes. */
export const goalsAlone = (name: PictureName): readonly string[] => pictureOf(name).goals;

/** What the kind's schema says of a picture, in its scene, in a move and in a state. */
export const schemaAlone = (
  name: PictureName,
): { readonly options: Schema; readonly move: Schema; readonly state: Schema } =>
  pictureOf(name).schema;
