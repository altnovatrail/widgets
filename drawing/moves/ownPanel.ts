// What a mode of moves whose drawing has files of its own gives the panel: what it lays, its parts
// with what they show, what a tap acts on and does, and the words the panel says of it. The modes
// before it share theirs by shown.ts, gesture.ts and motion.ts, which ask a mode of its own file
// first.
import type { Move, State } from "../../kinds/moves/kind.js";
import type { CountersScene, DaysScene, Scene, StreamScene } from "../../kinds/moves/scene.js";
import type { Aimed, StagePart } from "../panel.js";
import type { Item, Over, Told } from "./items.js";
import type { Layout } from "./layout.js";
import type { Motion } from "./moment.js";
import type { Seen } from "./rows.js";
import type { Language } from "./text.js";

/** A scene of a mode whose drawing has files of its own. */
export type OwnScene = CountersScene | DaysScene | StreamScene;

export const isOwn = (scene: Scene): scene is OwnScene =>
  scene.mode === "counters" || scene.mode === "days" || scene.mode === "stream";

/** A view of a scene of one mode. */
export type Of<S extends Scene> = Omit<Seen, "scene"> & { readonly scene: S };

/** What a tap does: plays a move; or chooses a part for the next tap, none to let it go. */
export type Act =
  { readonly move: Move } | { readonly choose: string | undefined; readonly says: string };

/** What the panel says of a move just made, `seen` where the eye needs it too. */
export interface Said {
  readonly words: string;
  readonly seen: boolean;
}

export interface OwnPanel<S extends OwnScene> {
  /** Everything a view lays under the marks, back to front. */
  items(seen: Of<S>, l: Layout, over: Over): Item[];
  /** Every part by its ID, those hidden among them, with what it shows. */
  parts(seen: Of<S>, l: Layout, over: Over): ReadonlyMap<string, Told>;
  /** What a tap acts on, from the left and then down. */
  targets(seen: Of<S>, l: Layout): Aimed[];
  /** What a tap on a part does, with a part chosen before it or none. */
  act(seen: Of<S>, part: string, chosen: string | undefined, lang: Language): Act;
  /** The parts a move's taps land on, in their order. */
  moved(seen: Of<S>, move: Move): readonly string[];
  /** What a showing of the next move rings beside them, for a panel laid without its buttons. */
  rung?(move: Move): readonly string[];
  /** The parts the answer rings. */
  answered(seen: Of<S>, l: Layout, over: Pick<Over, "showing">): readonly string[];
  /** The motion between the states of two views; none where the change takes a move back. */
  motion(
    scene: S,
    before: Pick<Seen, "state" | "trail">,
    after: Pick<Seen, "state" | "trail">,
  ): Motion | undefined;
  /** What the panel is, for a screen reader. */
  label(scene: S, lang: Language): string;
  /** The words a tap may bring to the line under the panel. */
  words(scene: S, lang: Language): readonly string[];
  /** Why the rules refused a tap's move. */
  refused(scene: S, reason: string, lang: Language): string;
  /** What is said of a move a tap just made, from the parts as they stand. */
  told(seen: Of<S>, l: Layout, move: Move, parts: readonly StagePart[], lang: Language): Said;
  /** The buttons that make a move, by their parts. */
  buttons(scene: S): readonly string[];
  /** Whether the learner plays moves of their own, to take back. */
  plays(scene: S): boolean;
}

/** The state a showing of the answer ends at; undefined where none is shown or it makes no move. */
export const answerState = ({ showing }: Pick<Over, "showing">): State | undefined =>
  showing?.answer?.path.at(-1)?.state;

/** Whether the learner went on between two views, by a move of their own: none taken back. */
export const wentOn = (before: Pick<Seen, "trail">, after: Pick<Seen, "trail">): boolean =>
  (after.trail?.moves.length ?? 0) > (before.trail?.moves.length ?? 0);
