// The kind tree, in its mode of ways: choices step by step, a branch for each. A learner taps a
// node laid and not grown, grow, and its children are laid, the next level's things; or taps an
// option of those the scene lays, choose, the guess of a riddle or the answer of a task, another
// tap moving the choice and a tap on the option chosen letting it go. Nothing folds a node: undo is
// the shell's. A goal asks how many ways there are, read off the scene whatever a move reaches, met
// where the option chosen is that number; or the tree grown whole, the fewest taps that grow it.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read } from "../../cores/kind.js";
import { byUnits, leaves, readScene, type Scene as SceneRead } from "./scene.js";

/**
 * A scene of tree as the kind reads it, with the count of ways its goal asks and the witness that
 * shows it, and, where the scene lays options, the one whose ID is the count; null each where the
 * goal asks no count, the option where the scene lays none.
 */
export type Scene = SceneRead & {
  readonly count: number | null;
  readonly witness: { readonly [member: string]: Json } | null;
  readonly answering: string | null;
};

/**
 * The nodes grown, sorted by UTF-16 code units, where the scene plays grow; the option chosen, by
 * its ID, or null, where it plays choose.
 */
export type State = {
  readonly grown?: readonly string[];
  readonly chosen?: string | null;
};

/** A tap on a node, by its ID, or on an option, by its ID. */
export type Move = { readonly grow: string } | { readonly choose: string };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/**
 * The nodes a state holds grown; from outside, a list no taps reach — no list of text, or a node
 * the tree lacks, a leaf, or one whose parent is not grown — counts as the scene's.
 */
export function grownOf(scene: SceneRead, state: State): ReadonlySet<string> {
  const value: unknown = isObject(state) ? state.grown : undefined;
  if (!Array.isArray(value)) return new Set(scene.grown);
  const grown = new Set<unknown>(value);
  const reached = value.every((id) => {
    const node = typeof id === "string" ? scene.nodes.get(id) : undefined;
    return (
      node !== undefined &&
      node.children.length > 0 &&
      (node.parent === null || grown.has(node.parent))
    );
  });
  return new Set(reached ? (value as string[]) : scene.grown);
}

/** The option a state holds chosen; one the scene does not lay counts as none. */
export function chosenOf(scene: SceneRead, state: State): string | null {
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return typeof value === "string" && scene.options?.some((option) => option.id === value) === true
    ? value
    : null;
}

/** A state of the scene: a member for what it plays, so that one position is one JSON. */
const stateOf = (scene: SceneRead, grown: ReadonlySet<string>, chosen: string | null): State => ({
  ...(scene.grow ? { grown: [...grown].sort(byUnits) } : {}),
  ...(scene.choose ? { chosen } : {}),
});

/** Whether a node is laid: the root, or a child of a node grown. */
const laid = (scene: SceneRead, grown: ReadonlySet<string>, id: string): boolean => {
  const node = scene.nodes.get(id);
  return node !== undefined && (node.parent === null || grown.has(node.parent));
};

function grow(scene: SceneRead, state: State, id: unknown): Played<State> {
  if (!scene.grow) return refuse("op-not-in-scene");
  if (typeof id !== "string") return refuse("not-a-move");
  const grown = grownOf(scene, state);
  if (!laid(scene, grown, id)) return refuse("no-node");
  if (grown.has(id)) return refuse("grown");
  if (scene.nodes.get(id)?.children.length === 0) return refuse("leaf");
  return {
    ok: true,
    state: stateOf(scene, new Set([...grown, id]), chosenOf(scene, state)),
  };
}

function play(scene: SceneRead, state: State, played: Move): Played<State> {
  const m: unknown = played;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  if (Object.hasOwn(m, "grow")) return grow(scene, state, m.grow);
  if (!Object.hasOwn(m, "choose")) return refuse("not-a-move");
  if (!scene.choose) return refuse("op-not-in-scene");
  if (typeof m.choose !== "string") return refuse("not-a-move");
  if (scene.options?.some((option) => option.id === m.choose) !== true) {
    return refuse("no-option");
  }
  const chosen = chosenOf(scene, state) === m.choose ? null : m.choose;
  return { ok: true, state: stateOf(scene, grownOf(scene, state), chosen) };
}

/** Whether every node with children is grown: the tree grown whole. */
const whole = (scene: SceneRead, grown: ReadonlySet<string>): boolean =>
  [...scene.nodes.values()].every((node) => node.children.length === 0 || grown.has(node.id));

/**
 * The kind tree with its limits of states and of work. It refuses what is no move, not-a-move; a
 * move the scene does not play, op-not-in-scene; a node the tree lacks or has not laid, no-node; one
 * grown already, grown; a leaf, with nothing to grow, leaf; a tap on an option the scene does not
 * lay, no-option. As it reads, beyond the scene's own refusals, it refuses a count with options
 * none of which is the count.
 */
export function treeKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read(input: unknown): Read<Scene> {
      const read = readScene(input);
      if (!read.ok) return read;
      const scene = read.scene;
      if (scene.goal?.ways !== "count") {
        return { ok: true, scene: { ...scene, count: null, witness: null, answering: null } };
      }
      // Every leaf is one thing of each level, so every leaf is a way.
      const ways = leaves(scene).map((leaf) => leaf.id);
      const count = ways.length;
      const answering = scene.options?.find((option) => option.id === String(count)) ?? null;
      if (scene.options !== null && answering === null) {
        return {
          ok: false,
          errors: [{ path: "/options", message: "an option whose ID is the count, in figures" }],
        };
      }
      return {
        ok: true,
        scene: { ...scene, count, witness: { ways }, answering: answering?.id ?? null },
      };
    },

    start: (scene: Scene): State => stateOf(scene, new Set(scene.grown), null),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play,

    // Each node laid and not grown, with children to grow, top to bottom; then each option.
    moves(scene: Scene, state: State): readonly Move[] {
      const grown = grownOf(scene, state);
      const nodes = scene.grow
        ? [...scene.nodes.values()].filter(
            (node) =>
              node.children.length > 0 && !grown.has(node.id) && laid(scene, grown, node.id),
          )
        : [];
      return [
        ...nodes.map((node): Move => ({ grow: node.id })),
        ...(scene.choose ? (scene.options ?? []) : []).map(
          (option): Move => ({ choose: option.id }),
        ),
      ];
    },

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets(scene: Scene, state: State): boolean {
      if (scene.goal?.ways === "grown") return whole(scene, grownOf(scene, state));
      return scene.answering !== null && chosenOf(scene, state) === scene.answering;
    },

    asks(scene: Scene): Ask<State> {
      const { count, witness } = scene;
      return count === null || witness === null
        ? { key: "fewest" }
        : { key: "value", value: count, witness };
    },
  };
}
