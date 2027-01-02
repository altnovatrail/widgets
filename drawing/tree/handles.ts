// The handles of tree beside the shell's, all of the class solve: the taps of the panel — a node
// grown, an option chosen, a coin taken, a value tried on the hidden coins — as the learner makes
// them, and the tray's payment kept as a line of the table; every node of one group grown in an
// order and a line laid on the tray, which a lesson's fork plays by its option and no tap makes; the next
// place opened, the ends of one set framed and a match turned, as taps make them, and the claims and
// tables a fork lays; of equal cases, a card joined, every card, a case opened, its number written and
// a cell marked, as taps make them, and the cells of one sum, which a lesson's view marks;
// and the solver's showings — of ways, the ways and the answer, read off the scene with no search;
// of coins, a holder's counting on, the ways to pay, read off the solver's state graph, and the
// answer. The kind has no handle of the class show of its own: the shell's highlight shows a part.

import { inCases } from "../../kinds/tree/cases.js";
import type { CasesClaim } from "../../kinds/tree/casesForms.js";
import type { Claim } from "../../kinds/tree/choices.js";
import type { Move, Scene, State } from "../../kinds/tree/kind.js";
import { type Order, optionPart } from "../../kinds/tree/scene.js";
import file from "../../kinds/tree/tree.handles.json" with { type: "json" };
import type { Handle } from "../../shell/widget.js";
import { moveHandle, type SceneShowings, sceneHandle, specIn } from "../handles.js";
import { boardAnswer, boardWays } from "./boardShowings.js";
import { casesAnswer } from "./casesPanel.js";
import { coinsAnswer, coinWaysShown, countShown } from "./coinsShowings.js";
import { inWays } from "./layout.js";
import { answerShown, type Showing, waysShown } from "./showings.js";

/** A handle of tree, which acts with a panel that lays the solver's showings. */
export type TreeHandle = Handle<Scene, State, Move, SceneShowings<Showing>>;

/** The handle of a name, as the file of tree's handles lists it. */
export const spec = specIn("tree", file);

/**
 * Chooses an option as the learner's tap does; refused as `bad-arguments` on an option the lesson's
 * step hides, which is none of the widget's parts while it stands. Before the panel lays its parts
 * the rules alone judge the call.
 */
const choose: TreeHandle = {
  ...spec("choose"),
  run(args, hand) {
    // Its schema holds the argument to a string.
    const option = args.option as string;
    const hidden =
      hand.parts.length > 0 &&
      !hand.parts.includes(optionPart(option)) &&
      (hand.scene.options ?? []).some((o) => o.id === option);
    if (hidden) return { ok: false, reason: "bad-arguments" };
    const taken = hand.play({ choose: option });
    return taken.ok ? { ok: true } : taken;
  },
};

/** The handles of tree beside the shell's, in the order of their file. */
export const treeHandles: readonly TreeHandle[] = [
  // Their schemas hold each argument to its type: a node, an option, a coin and a holder by the
  // kind's patterns of their IDs, an order by its names, a value by the coins'.
  moveHandle(spec("grow"), (args): Move => ({ grow: args.node as string })),
  moveHandle(
    spec("grow_all"),
    (args): Move => ({
      "grow-all": typeof args.order === "string" ? { order: args.order as Order } : {},
    }),
  ),
  choose,
  moveHandle(spec("take"), (args): Move => ({ take: args.part as string })),
  moveHandle(spec("guess"), (args): Move => ({ guess: args.value as number })),
  moveHandle(spec("keep"), (): Move => ({ keep: true })),
  moveHandle(
    spec("suppose"),
    (args): Move => ({
      suppose: (args.count ?? args.line) as Claim | CasesClaim | readonly number[],
    }),
  ),
  moveHandle(spec("open"), (): Move => ({ open: true })),
  moveHandle(spec("same"), (): Move => ({ same: true })),
  moveHandle(spec("turn"), (args): Move => ({ turn: args.match as string })),
  moveHandle(
    spec("lay"),
    (args): Move => ({ lay: args.results as { readonly [match: string]: string } }),
  ),
  moveHandle(spec("swap"), (args): Move => ({ swap: args.card as string })),
  moveHandle(spec("swap_all"), (): Move => ({ all: true })),
  moveHandle(spec("case"), (args): Move => ({ case: args.case as string })),
  moveHandle(spec("ends"), (args): Move => ({ ends: args.count as number })),
  moveHandle(spec("lucky"), (args): Move => ({ lucky: args.cell as string })),
  moveHandle(spec("sum"), (args): Move => ({ sum: args.sum as number })),
  sceneHandle(spec("show_count"), (scene: Scene, args) =>
    countShown(scene, args.holder as string | undefined),
  ),
  sceneHandle(spec("show_ways"), (scene: Scene, _args, state: State, solver) => {
    if (inWays(scene)) return waysShown(scene, state);
    if (inCases(scene)) return "no-ways";
    return scene.coins === null ? boardWays(scene) : coinWaysShown(scene, state, solver);
  }),
  sceneHandle(spec("show_answer"), (scene: Scene, _args, state: State, solver) => {
    if (inWays(scene)) return answerShown(scene, state);
    if (inCases(scene)) return casesAnswer(scene, state);
    return scene.coins === null ? boardAnswer(scene, state) : coinsAnswer(scene, state, solver);
  }),
];
