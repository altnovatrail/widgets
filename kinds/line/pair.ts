// The operation pair: two cards of a row joined, whose sum the panel writes on the arc over them,
// and the same two again parted. The solver tries the pairs from the ends inward alone, in any
// order, as a child may join them: every way of pairing ten cards is 9,496 states, and the row's sum
// needs only these. On a row with signs only two neighbours join, each card with its own sign, and
// the solver tries the first with the second, the third with the fourth and so on, in any order too:
// twelve cards are 64 states. A state that joins others is played like any, and lies outside the graph. A
// count of pairs supposed goes with the first pair the learner joins or parts.
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { isPlace, type Line, type State, unsupposed } from "./line.js";
import { allows, type Operation } from "./operation.js";
import { maxSigned, type Pair, pairsAsked, pairsOf } from "./pairs.js";
import { noOptions, readNone } from "./posts.js";

const pairSchema = (description: string) => ({
  description,
  type: "array",
  items: { description: "A place, by its number.", $ref: "#/$defs/place" },
  minItems: 2,
  maxItems: 2,
  uniqueItems: true,
});

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

export const pair: Operation<true> = {
  name: "pair",
  schema: {
    options: noOptions(
      "Join two cards of the row in a pair, their sum on an arc over them; the same two again part; on a row with signs two neighbours alone, what they leave on the arc. Only on a line whose cards are joined in pairs, by its member pairs; no parameters.",
    ),
    move: pairSchema(
      "Join the cards on two places, by the places' numbers in either order, neither in a pair with another; or part them where the two are joined.",
    ),
    state: {
      member: "pairs",
      schema: {
        description: "The pairs joined, by their first places in ascending order.",
        type: "array",
        items: pairSchema("A pair: its first place and its second."),
        maxItems: maxSigned / 2,
      },
    },
  },
  scene: [
    {
      description: "Pairs joined only on a row whose cards are joined in pairs.",
      not: {
        properties: {
          operations: allows("pair"),
          line: {
            description: "A line with no pairs.",
            not: {
              properties: { pairs: { description: "Joined in pairs.", const: true } },
              required: ["pairs"],
            },
          },
        },
        required: ["operations", "line"],
      },
    },
  ],

  read(value: unknown, line: Line, path: string, errors: SceneError[]) {
    if (readNone(value, path, errors) === undefined) return undefined;
    if (line.pairs) return true;
    errors.push({ path, message: "a line whose cards are joined in pairs, by its member pairs" });
    return undefined;
  },
  start: () => [],

  play(line: Line, _options: true, state: State, move: Json): Played<State> {
    if (!Array.isArray(move) || move.length !== 2) return refuse("no-pair");
    const [one, other] = move as readonly Json[];
    if (!isPlace(line, one) || !isPlace(line, other)) return refuse("no-place");
    if (one === other) return refuse("no-pair");
    const [a, b]: Pair = one < other ? [one, other] : [other, one];
    if (line.signs && b !== a + 1) return refuse("not-neighbours");
    const pairs = pairsOf(line, state);
    const rest = pairs.filter((pair) => pair[0] !== a || pair[1] !== b);
    if (rest.some((pair) => pair.includes(a) || pair.includes(b))) return refuse("paired");
    const next = rest.length < pairs.length ? rest : [...rest, [a, b] as const];
    return {
      ok: true,
      state: {
        ...state,
        ...unsupposed(state),
        pairs: next.map((p) => [...p]).sort((p, q) => (p[0] ?? 0) - (q[0] ?? 0)),
      },
    };
  },

  moves(line: Line, _options: true, state: State) {
    const joined = pairsOf(line, state);
    const asked = pairsAsked(line);
    const has = (pairs: readonly Pair[], [a, b]: Pair) =>
      pairs.some(([c, d]) => a === c && b === d);
    // Of a state that joined other cards the pairs that make the sum are no longer the way on.
    if (!joined.every((pair) => has(asked, pair))) return [];
    return asked.filter((pair) => !has(joined, pair)).map((pair) => [...pair]);
  },
};
