// What the tests of beads, of two days and of a stream share: a view laid at a width with what is
// over it, its parts by their IDs, the answer as the solver gives it, and the texts of a look.
import { moves } from "../../kinds/moves/index.ts";
import type { Move, State } from "../../kinds/moves/kind.ts";
import type { Scene } from "../../kinds/moves/scene.ts";
import { answersAt, sceneGraph } from "../../shell/lesson.ts";
import type { Solved } from "../../shell/widget.ts";
import type { StagePart } from "../panel.ts";
import type { Over } from "./items.ts";
import { type Layout, layout } from "./layout.ts";
import type { Seen } from "./rows.ts";
import { answerShown, nextShown, type Showing } from "./showings.ts";
import { partsOf, shownItems } from "./shown.ts";
import { PANEL, PLAIN, textsOf } from "./vectors.fixture.ts";

/** The solver at a view of a scene, as the shell asks it. */
export const solverOf =
  ({ state }: Seen, input: unknown) =>
  (): Solved<State, Move> => {
    const graph = sceneGraph(moves, input, "0");
    const answers = graph && answersAt(graph, state);
    return answers === undefined ? { ok: false, reason: "no-graph" } : { ok: true, answers };
  };

/** A showing of the next move or of the answer, which the solver has. */
export function shownBy(seen: Seen, input: unknown, of: "next" | "answer"): Showing {
  const shows = of === "next" ? nextShown : answerShown;
  const showing = shows(seen, solverOf(seen, input));
  if (typeof showing === "string") throw new Error(showing);
  return showing;
}

/** A view laid: its texts of a look, and its parts by their IDs. */
export function laid(
  seen: Seen & { readonly scene: Scene },
  over: Partial<Over> = {},
  width = PANEL,
) {
  const l: Layout = layout(seen.scene, width);
  const all: Over = { ...PLAIN, ...over };
  const items = shownItems(seen, l, all);
  const parts = new Map(partsOf(seen, l, all).map((part): [string, StagePart] => [part.id, part]));
  return {
    l,
    items,
    parts,
    texts: (look: string) => textsOf(items, look),
    /** What a part shows; undefined where the panel reports none. */
    look: (id: string) => parts.get(id)?.look,
    /** The parts a showing rings as the answer. */
    answers: () =>
      [...parts.values()].filter(({ look }) => look.includes("answer")).map(({ id }) => id),
  };
}
