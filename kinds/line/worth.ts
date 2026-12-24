// The goal of a line with braces: what a run of its gaps comes to, one gap told by the worths the
// braces give of other runs. The trap is to count the trees, not the gaps between them.
import { object } from "../../cores/json.js";
import type { Ask, SceneError } from "../../cores/kind.js";
import { gapsOf, gapWorth, type Run, readRun, runMembers, same } from "./braces.js";
import { chosenCard } from "./ends.js";
import type { Line, State } from "./line.js";
import type { Goal } from "./operation.js";

export interface WorthOptions extends Run {
  /** What one gap comes to, and how many the run has. */
  readonly each: number;
  readonly gaps: number;
}

export const worth: Goal<WorthOptions> = {
  name: "worth",
  schema: {
    description:
      "What a run of the line's gaps comes to, by the worths its braces give of other runs: the first tree to the fifth 36 metres apart, one gap is 9, and the first to the twelfth, eleven gaps, 99. The key is read off the scene with no search, its witness what one gap comes to and how many the run has. Refused where no brace gives a worth, where a brace gives this run's, or where the brace with the \"?\" is over another run. A state meets it where the thing among the options chosen is a card of the number.",
    type: "object",
    properties: runMembers("the run"),
    required: ["from", "to"],
    unevaluatedProperties: false,
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]): WorthOptions | undefined {
    const o = object(value, path, errors, ["from", "to"]);
    const run = o === undefined ? undefined : readRun(o, line, path, errors);
    if (run === undefined) return undefined;
    const each = gapWorth(line);
    const braces = line.braces?.runs ?? [];
    if (each === null) {
      errors.push({ path, message: "a line of which a brace gives what a run of gaps comes to" });
      return undefined;
    }
    if (braces.some((brace) => (brace.worth === null) !== same(brace, run))) {
      errors.push({
        path,
        message:
          'a run no brace gives the worth of, the one under the brace with the "?" where one has it',
      });
      return undefined;
    }
    return { ...run, each, gaps: gapsOf(line, run) };
  },

  meets: (line: Line, goal: WorthOptions, state: State): boolean =>
    chosenCard(line, state, goal.each * goal.gaps),

  asks: (_line: Line, goal: WorthOptions): Ask<State> => ({
    key: "value",
    value: goal.each * goal.gaps,
    witness: { each: goal.each, gaps: goal.gaps },
  }),
};
